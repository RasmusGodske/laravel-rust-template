/**
 * What makes a review converge, with no model: the severity scale, the rounds, the skips, and the state one round hands to the next.
 *
 * - A finding has a level: `blocker` (breaks something or is unsafe), `should_fix` (works but causes trouble later) or
 *   `nice_to_have` (naming, wording, tidying; never blocks).
 * - Round 1 reviews the whole change. Later rounds only check that the earlier blockers and should-fixes were fixed or validly
 *   skipped, and only raise NEW blockers on lines the fixes touched.
 * - After `ROUND_CAP` rounds the open should-fixes become follow-ups; only an unresolved blocker still blocks.
 */

export const SEVERITIES = ['blocker', 'should_fix', 'nice_to_have'];
export const ROUND_CAP = 3;
const MARKER = 'review-state';

/** A level the reviewer gave, or `should_fix` when it gave none that we know: a finding with no level must still be answered. */
export function severityOf(value) {
    return SEVERITIES.includes(value) ? value : 'should_fix';
}

/** A finding's name across rounds: its lens, point and file, with a number when one point fails twice in one file. */
export function findingId(finding, taken) {
    const base = `${finding.lens}-${finding.point}:${finding.file ?? 'none'}`;
    let id = base;
    for (let n = 2; taken.has(id); n += 1) id = `${base}#${n}`;
    taken.add(id);
    return id;
}

/** The reasons for skipping a finding, written by the author as `skip <id>: <reason>` on a line of a comment. */
export function parseSkips(bodies) {
    const skips = {};
    for (const body of bodies)
        for (const match of String(body).matchAll(/^\s*skip\s+(\S+?):\s+(\S.*)$/gim)) skips[match[1]] = match[2].trim();
    return skips;
}

/** What a round hands on: the round, the commit it reviewed and the findings that still matter. */
export function stateOf(report) {
    return {
        round: report.round,
        head: report.head,
        verdict: report.verdict,
        findings: report.findings.filter((finding) => finding.status !== 'fixed'),
    };
}

export const embedState = (state) => `<!-- ${MARKER} ${JSON.stringify(state).replaceAll('--', '\\u002d\\u002d')} -->`;

/** The state inside a review comment, or null. Only the comment's own marker counts. */
export function readState(body) {
    const match = new RegExp(`<!-- ${MARKER} (\\{.*\\}) -->`).exec(String(body));
    if (!match) return null;
    try {
        const state = JSON.parse(match[1]);
        return Array.isArray(state.findings) && Number.isInteger(state.round) ? state : null;
    } catch {
        return null;
    }
}

/** The lines a diff added, by file, from the annotated diff (`  123 +text`): where a later round may still raise a blocker. */
export function addedLines(annotated) {
    const added = new Map();
    let file = null;
    for (const line of annotated.split('\n')) {
        const header = /^FILE (.+)$/.exec(line);
        if (header) file = header[1];
        const match = /^\s*(\d+) \+/.exec(line);
        if (match && file) {
            if (!added.has(file)) added.set(file, new Set());
            added.get(file).add(Number(match[1]));
        }
    }
    return added;
}

/** Whether a finding of an earlier round still has to be settled by this one. */
export const isOpen = (finding) => finding.status === 'open';

/** The finding ids a push says it fixes: lines `fixes <id>, <id>` in the messages of its commits. */
export function parseClaims(messages) {
    const claimed = new Set();
    for (const match of String(messages).matchAll(/^\s*fix(?:es|ed)?:?\s+(\S.*)$/gim))
        for (const id of match[1].split(/[,\s]+/)) if (id.includes(':')) claimed.add(id.replace(/[.;]+$/, ''));
    return [...claimed].sort();
}
