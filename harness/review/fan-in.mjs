import { ROUND_CAP, addedLines, embedState, findingId, severityOf, stateOf } from './rounds.mjs';

/**
 * Fan in, with no model: merges what each lens's reviewer answered into one report and one verdict.
 *
 * Round 1 (and a restarted round): a point is a finding when it is `not_followed`, with a level (blocker, should_fix,
 * nice_to_have). A point the reviewer did not answer is a should-fix. A finding that names a file the lens did not cover is dropped.
 *
 * A later round: the earlier open findings are settled (fixed, skipped with a reason the reviewer accepts, or still open),
 * and the only new finding allowed is a blocker on a line the push added.
 *
 * Every finding ends as `fixed`, `skipped` (with its reason), `reported` (a nice-to-have, never blocks), `follow_up` (a should-fix
 * left after the round cap) or `open`. Only `open` blocks. A blocker is never skipped and never turns into a follow-up.
 */
export function fanIn(applied, answers, context = {}) {
    const {
        round = 1,
        previous = null,
        skips = {},
        annotated = {},
        head = null,
        final = false,
        accepted = [],
    } = context;
    const later = Boolean(previous);
    const taken = new Set();
    const findings = [];
    const dropped = [];
    let followed = 0;

    // Earlier findings carried over.
    for (const old of previous?.findings ?? []) {
        taken.add(old.id);
        if (old.status !== 'open') {
            findings.push(old);
            continue;
        }
        const answer = (answers[old.lens]?.previous ?? []).find((entry) => entry.id === old.id);
        const skipReason = skips[old.id];
        if (answer?.status === 'fixed') findings.push({ ...old, status: 'fixed' });
        else if (answer?.status === 'skip_accepted' && skipReason && old.severity === 'should_fix')
            findings.push({ ...old, status: 'skipped', skip: skipReason });
        else
            findings.push({
                ...old,
                status: 'open',
                why: answer?.why || (answer ? old.why : 'the reviewer did not say it was fixed'),
                note: answer?.status === 'skip_rejected' ? `skip rejected: ${answer.why ?? ''}` : (old.note ?? ''),
            });
    }

    // New findings.
    for (const { lens, files } of applied) {
        const given = new Map((answers[lens.name]?.points ?? []).map((answer) => [Number(answer.n), answer]));
        const added = later || final ? addedLines(annotated[lens.name] ?? '') : null;
        for (const point of lens.points) {
            const answer = given.get(point.n);
            if (!answer) {
                if (later || final) continue;
                findings.push({
                    id: findingId({ lens: lens.name, point: point.n, file: null }, taken),
                    lens: lens.name,
                    point: point.n,
                    text: point.text,
                    file: null,
                    line: null,
                    severity: 'should_fix',
                    consequence: '',
                    why: 'the reviewer did not answer this point',
                    status: 'open',
                });
            } else if (answer.verdict === 'not_followed') {
                const severity = severityOf(answer.severity);
                if (answer.file && !files.includes(answer.file))
                    dropped.push({
                        lens: lens.name,
                        point: point.n,
                        file: answer.file,
                        why: 'the file is not one the lens covered',
                    });
                else if (
                    final &&
                    severity === 'blocker' &&
                    accepted.some((skipped) => skipped.lens === lens.name && skipped.point === point.n) &&
                    !String(answer.what_is_new ?? '').trim()
                )
                    dropped.push({
                        lens: lens.name,
                        point: point.n,
                        file: answer.file ?? null,
                        why: 'a round accepted a skip for this, and the final pass says nothing that is new',
                    });
                else if ((later || final) && severity !== 'blocker')
                    dropped.push({
                        lens: lens.name,
                        point: point.n,
                        file: answer.file ?? null,
                        why: final
                            ? 'the final pass reports blockers only'
                            : 'a later round raises only new blockers, not earlier code',
                    });
                else if (later && !added.get(answer.file)?.has(Number(answer.line)))
                    dropped.push({
                        lens: lens.name,
                        point: point.n,
                        file: answer.file ?? null,
                        why: 'a later round raises new blockers only on lines the push added',
                    });
                else
                    findings.push({
                        id: findingId({ lens: lens.name, point: point.n, file: answer.file ?? null }, taken),
                        lens: lens.name,
                        point: point.n,
                        text: point.text,
                        file: answer.file ?? null,
                        line: answer.line ?? null,
                        severity,
                        consequence: answer.consequence ?? '',
                        why: `${answer.why ?? ''}${answer.what_is_new ? ` New since the skip: ${answer.what_is_new}` : ''}`.trim(),
                        status: severity === 'nice_to_have' ? 'reported' : 'open',
                    });
            } else followed += 1;
        }
    }

    // The round cap: after it, what is left of the should-fixes becomes follow-ups. A blocker never does.
    if (round > ROUND_CAP)
        for (const finding of findings)
            if (finding.status === 'open' && finding.severity === 'should_fix') finding.status = 'follow_up';

    findings.sort(
        (a, b) =>
            a.lens.localeCompare(b.lens) ||
            a.point - b.point ||
            String(a.file).localeCompare(String(b.file)) ||
            (a.line ?? 0) - (b.line ?? 0),
    );
    const beyond = Object.values(answers).flatMap((answer) => answer?.beyond_fixes ?? []);
    const report = {
        verdict: findings.some((finding) => finding.status === 'open') ? 'changes_requested' : 'pass',
        round,
        head,
        findings,
        dropped,
        beyond,
        followed,
    };
    return report;
}

const where = (finding) =>
    finding.file ? `${finding.file}${finding.line ? `:${finding.line}` : ''}` : 'no place given';

const entry = (finding) =>
    [
        `- **${finding.lens} ${finding.point}** (${where(finding)}) ${finding.severity.replace('_', '-')}: ${finding.text ?? finding.why}`,
        `  ${finding.consequence ? `If it ships: ${finding.consequence} ` : ''}${finding.why ?? ''}${finding.note ? ` (${finding.note})` : ''}`,
        `  id: \`${finding.id}\``,
    ].join('\n');

export function toMarkdown(report) {
    const by = (status) => report.findings.filter((finding) => finding.status === status);
    const open = by('open');
    const title = report.final ? 'Final pass (blockers only)' : `Review, round ${report.round}`;
    const lines = [
        open.length === 0
            ? `${title}: **pass**. ${report.followed} points followed or not applicable.`
            : `${title}: **changes requested**. ${open.length} to settle.`,
        '',
    ];
    if (open.length > 0) {
        lines.push(
            '### To settle',
            '',
            'Fix it and say so in the commit message (`fixes <id>`), or, for a should-fix only, reply with a comment `skip <id>: <reason>`. A blocker cannot be skipped.',
            '',
            ...open.map(entry),
            '',
        );
    }
    if (by('fixed').length > 0) lines.push('### Fixed', '', ...by('fixed').map((finding) => `- \`${finding.id}\``), '');
    if (by('skipped').length > 0)
        lines.push('### Skipped, reason accepted', '', ...by('skipped').map((f) => `- \`${f.id}\`: ${f.skip}`), '');
    if (by('reported').length > 0)
        lines.push('### Nice to have (reported, never blocks)', '', ...by('reported').map(entry), '');
    if (by('follow_up').length > 0)
        lines.push(
            `### Follow-ups (the round cap of ${ROUND_CAP} is reached; these no longer block)`,
            '',
            ...by('follow_up').map(entry),
            '',
        );
    if (report.reset) lines.push(`_Round count restarted: ${report.reset}._`, '');
    const notes = report.plan?.claimNotes ?? [];
    if (notes.length > 0)
        lines.push(
            '### What the review could not read in the commit messages',
            '',
            ...notes.map((note) => `- ${note}`),
            '',
        );
    // The round's state goes with the comment; a final pass that found blockers adds them to it, so that the next round can be told they are fixed.
    if (!report.final) lines.push(embedState(stateOf(report)));
    else if (report.state && open.length > 0) lines.push(embedState(report.state));
    return `${lines.join('\n').trimEnd()}\n`;
}
