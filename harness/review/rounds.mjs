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

/**
 * The state inside a review comment, or null. Only the comment's own marker counts, and when the comment has two (the round's, then the final pass's, which
 * adds its blockers to it) the last one is the state.
 */
export function readState(body) {
    const matches = [...String(body).matchAll(new RegExp(`<!-- ${MARKER} (\\{.*\\}) -->`, 'g'))];
    const last = matches.at(-1);
    if (!last) return null;
    try {
        const state = JSON.parse(last[1]);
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

/** Every word a push names after `fixes`, as written. */
function claimedWords(messages) {
    const words = [];
    for (const match of String(messages).matchAll(/^\s*fix(?:es|ed)?:?\s+(\S.*)$/gim))
        for (const word of match[1].split(/[,\s]+/)) words.push(word.replace(/[.;]+$/, ''));
    return words.filter(Boolean);
}

/** The finding ids a push says it fixes: lines `fixes <id>, <id>` in the messages of its commits. */
export function parseClaims(messages) {
    return [...new Set(claimedWords(messages).filter((word) => word.includes(':')))].sort();
}

/** What looks like the short name of a finding (`tests-1`, `ux-decisions-2`): a lens, a dash and a number. */
const SHORT_ID = /^[a-z][a-z-]*-\d+$/;

/**
 * What a push fixes, read against the findings that are open. A whole id is a claim when a finding with that id is open. A short id (`tests-1`) is a claim when exactly
 * one open finding starts with it; otherwise the review says so in plain words (`notes`) instead of starting over without a reason.
 */
export function resolveClaims(messages, openIds) {
    const open = [...openIds];
    const claims = new Set();
    const notes = [];
    for (const word of claimedWords(messages)) {
        if (word.includes(':')) {
            if (open.includes(word)) claims.add(word);
            else
                notes.push(
                    `\`fixes ${word}\` matches no open finding: it may be fixed already, skipped, or not a finding of this review.`,
                );
        } else if (SHORT_ID.test(word)) {
            const matching = open.filter((id) => id.startsWith(`${word}:`));
            if (matching.length === 1) claims.add(matching[0]);
            else if (matching.length === 0)
                notes.push(
                    `\`fixes ${word}\` matches no open finding; write the whole id, as it stands on the \`id:\` line under the finding.`,
                );
            else
                notes.push(
                    `\`fixes ${word}\` matches ${matching.length} open findings (${matching.map((id) => `\`${id}\``).join(', ')}); write the whole id.`,
                );
        }
    }
    return { claims: [...claims].sort(), notes: [...new Set(notes)] };
}

/** The file a finding id names: `tests-1:src/a.rs#2` is `src/a.rs`. */
export const fileOfId = (id) => id.slice(id.indexOf(':') + 1).replace(/#\d+$/, '');

/** The part of a path that is its module: `src/modules/identity/...` and `resources/js/<layer>/modules/identity/...` are the module `identity`. */
function moduleRoot(file) {
    const match = /^(src\/modules\/[^/]+|resources\/js\/[^/]+\/modules\/[^/]+)\//.exec(file);
    return match ? match[1] : null;
}

/** What goes with any fix and is never more than it: records, pictures, tests, fixtures, translations, generated code and the scripts that take the pictures. */
const GOES_WITH_A_FIX = [
    /^docs\//,
    /\.(png|jpe?g|webp|gif|svg)$/i,
    /(^|\/)generated\//,
    /\.(test|spec)\.[cm]?[jt]sx?$/,
    /(^|\/)tests?\//,
    /\.fixtures\.[jt]s$/,
    /translations\/[^/]+\.ftl$/,
    /^harness\/dev\/.*pictures[^/]*\.mjs$/,
];

/**
 * The reviewer lists what a push holds beyond the fixes it names. What goes with a fix is not beyond it: the records, pictures, tests and translations of the fix,
 * the file a claimed fix changes, and a new file (a helper) in the module of a claimed fix that the fixed code names. The rest is new code: it restarts the round.
 */
export function beyondThatCounts(beyond, { claims = [], newFiles = [], claimedSources = [] } = {}) {
    const claimedFiles = new Set(claims.map(fileOfId));
    const claimedModules = new Set([...claimedFiles].map(moduleRoot).filter(Boolean));
    const added = new Set(newFiles);
    return beyond.filter((entry) => {
        const file = entry.file ?? '';
        if (GOES_WITH_A_FIX.some((pattern) => pattern.test(file))) return false;
        if (claimedFiles.has(file)) return false;
        // A new file in the module of a claimed fix is its helper when the fixed code names it.
        const stem = file.slice(file.lastIndexOf('/') + 1).replace(/\.[^.]+$/, '');
        if (
            added.has(file) &&
            claimedModules.has(moduleRoot(file)) &&
            claimedSources.some((text) => text.includes(stem))
        )
            return false;
        return true;
    });
}

/**
 * The state the next round starts from, when a final pass found blockers: the round's state with the final pass's open blockers in it, so that `fixes <id>` finds them.
 * A blocker whose id is already taken (the same point in the same file) is numbered.
 */
export function stateWithFinalBlockers(roundState, finalReport) {
    const findings = [...roundState.findings];
    const taken = new Set(findings.map((finding) => finding.id));
    for (const finding of finalReport.findings.filter((entry) => entry.status === 'open')) {
        let id = finding.id;
        for (let n = 2; taken.has(id); n += 1) id = `${finding.id.replace(/#\d+$/, '')}#${n}`;
        taken.add(id);
        findings.push({ ...finding, id });
    }
    const open = findings.some((finding) => finding.status === 'open');
    return {
        round: roundState.round,
        head: finalReport.head,
        verdict: open ? 'changes_requested' : roundState.verdict,
        findings,
    };
}
