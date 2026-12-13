/**
 * Fan in, with no model: merges what each lens's reviewer answered into one report and one verdict.
 * A point is a finding when it is `not_followed`. A point the reviewer did not answer counts as not followed.
 * A finding that names a file the lens did not cover is dropped: a reviewer reads only the changed files.
 */
export function fanIn(applied, answers) {
    const findings = [];
    const dropped = [];
    const followed = [];
    for (const { lens, files } of applied) {
        const given = new Map((answers[lens.name]?.points ?? []).map((answer) => [Number(answer.n), answer]));
        for (const point of lens.points) {
            const answer = given.get(point.n);
            if (!answer) {
                findings.push({
                    lens: lens.name,
                    point: point.n,
                    text: point.text,
                    file: null,
                    line: null,
                    why: 'the reviewer did not answer this point',
                });
            } else if (answer.verdict === 'not_followed') {
                if (answer.file && !files.includes(answer.file))
                    dropped.push({
                        lens: lens.name,
                        point: point.n,
                        file: answer.file,
                        why: 'the file is not one the lens covered',
                    });
                else
                    findings.push({
                        lens: lens.name,
                        point: point.n,
                        text: point.text,
                        file: answer.file ?? null,
                        line: answer.line ?? null,
                        why: answer.why ?? '',
                    });
            } else {
                followed.push({ lens: lens.name, point: point.n });
            }
        }
    }
    findings.sort(
        (a, b) =>
            a.lens.localeCompare(b.lens) ||
            a.point - b.point ||
            String(a.file).localeCompare(String(b.file)) ||
            (a.line ?? 0) - (b.line ?? 0),
    );
    return {
        verdict: findings.length === 0 ? 'pass' : 'changes_requested',
        findings,
        dropped,
        followed: followed.length,
    };
}

export function toMarkdown(report) {
    if (report.findings.length === 0)
        return `Review: **pass**. ${report.followed} points followed or not applicable.\n`;
    const lines = [`Review: **changes requested**. ${report.findings.length} point(s) not followed.`, ''];
    for (const finding of report.findings) {
        const where = finding.file ? `${finding.file}${finding.line ? `:${finding.line}` : ''}` : 'no place given';
        lines.push(`- **${finding.lens} ${finding.point}** (${where}): ${finding.text}`, `  ${finding.why}`);
    }
    return `${lines.join('\n')}\n`;
}
