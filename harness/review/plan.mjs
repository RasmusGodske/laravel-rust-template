#!/usr/bin/env node
/**
 * The plan of a review, with no model: which lenses apply to a change, which changed files each covers, and each
 * reviewer's brief and diff (every line carries its line number in the file). The same commits give the same plan.
 *
 * Usage: node harness/review/plan.mjs --base <ref> [--head <ref>] [--root <dir>] [--out <dir>]
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { globToRegExp, loadLenses } from './lenses.mjs';
import { resolveClaims } from './rounds.mjs';

/** What a review never reads: generated code, copies of the registry, lock files, the review's own output. */
const NOT_REVIEWED = [
    /^\.review\//,
    /\/generated\//,
    /^resources\/js\/stock-components\//,
    /(^|\/)package-lock\.json$/,
    /^Cargo\.lock$/,
    /^harness\/fixtures\//,
    /^public\//,
];

const git = (root, args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });

/** The changed files, and a unified diff of them with the new file's line number on every line. */
export function changeOf(root, base, head) {
    const mergeBase = git(root, ['merge-base', base, head]).trim();
    return { mergeBase, files: changedFiles(root, mergeBase, head) };
}

function changedFiles(root, from, head) {
    return git(root, ['diff', '--name-only', '--diff-filter=ACMR', from, head])
        .split('\n')
        .filter((file) => file && !NOT_REVIEWED.some((pattern) => pattern.test(file)))
        .sort();
}

export function annotatedDiff(root, mergeBase, head, files) {
    if (files.length === 0) return '';
    const raw = git(root, ['diff', '-U3', '--no-color', mergeBase, head, '--', ...files]);
    const out = [];
    let line = 0;
    for (const text of raw.split('\n')) {
        if (text.startsWith('diff --git')) out.push('', text.replace(/^diff --git a\/.* b\//, 'FILE '));
        else if (text.startsWith('@@')) {
            line = Number(/\+(\d+)/.exec(text)?.[1] ?? 0);
            out.push(text);
        } else if (
            text.startsWith('---') ||
            text.startsWith('+++') ||
            text.startsWith('index ') ||
            text.startsWith('new file') ||
            text.startsWith('deleted file')
        )
            continue;
        else if (text.startsWith('+')) out.push(`${String(line++).padStart(5)} ${text}`);
        else if (text.startsWith('-')) out.push(`      ${text}`);
        else if (text.startsWith(' ')) out.push(`${String(line++).padStart(5)} ${text}`);
    }
    return out.join('\n');
}

/**
 * The plan. Round 1 (and the final pass) covers the whole change. A later round covers what the push added since the last review
 * (`previous.head`), plus every lens that still has an open finding of its own to check.
 */
export function makePlan(root, base, head, { previous = null, skips = {} } = {}) {
    const whole = changeOf(root, base, head);
    const headSha = git(root, ['rev-parse', head]).trim();
    const lenses = loadLenses(root);
    let range = whole;
    let later = false;
    let claims = [];
    let claimNotes = [];
    let reset = null;
    const skipped = previous ? skippedIds(previous, skips) : [];
    // A new push, or, on the same commit, a skip the author wrote since: both are a later round.
    if (previous && (previous.head !== headSha || skipped.length > 0) && commitExists(root, previous.head)) {
        const openIds = new Set(
            previous.findings.filter((finding) => finding.status === 'open').map((finding) => finding.id),
        );
        ({ claims, notes: claimNotes } = resolveClaims(
            git(root, ['log', '--format=%B', `${previous.head}..${headSha}`]),
            openIds,
        ));
        // A push that says it fixes nothing is not a fix: it is new code, and gets the full review of a first round.
        if (claims.length > 0 || openIds.size === 0 || skipped.length > 0) {
            later = true;
            // What the push added since the last review, and only what belongs to the change: main merged into the branch brings other people's files into
            // that diff, and they are not part of this change (they are not in its diff against main).
            const ours = new Set(whole.files);
            range = {
                mergeBase: previous.head,
                files: changedFiles(root, previous.head, headSha).filter((file) => ours.has(file)),
            };
        } else reset = 'the push names no finding it fixes';
    }
    const open = (later ? previous.findings : []).filter((finding) => finding.status === 'open');
    const applied = [];
    for (const lens of lenses) {
        const patterns = lens.triggers.map(globToRegExp);
        const covered = range.files.filter((file) => patterns.some((pattern) => pattern.test(file)));
        const owed = open.filter((finding) => finding.lens === lens.name);
        const files = [...new Set([...covered, ...owed.map((finding) => finding.file).filter(Boolean)])].sort();
        if (covered.length > 0 || owed.length > 0) applied.push({ lens, files, covered, owed });
    }
    return {
        mergeBase: whole.mergeBase,
        diffBase: range.mergeBase,
        head: headSha,
        files: whole.files,
        later,
        reset,
        claims,
        claimNotes,
        previous: later ? previous : null,
        applied,
    };
}

/** The open should-fixes the author has given a reason to skip. */
export function skippedIds(previous, skips) {
    return previous.findings
        .filter((finding) => finding.status === 'open' && finding.severity === 'should_fix' && skips[finding.id])
        .map((finding) => finding.id);
}

function commitExists(root, sha) {
    try {
        git(root, ['cat-file', '-e', `${sha}^{commit}`]);
        return true;
    } catch {
        return false;
    }
}

export function writePlan(root, plan, out, mode = {}) {
    // The plan is rewritten each time; the kept answers (`cache/`) stay, so the same commit gives the same findings.
    mkdirSync(out, { recursive: true });
    for (const entry of readdirSync(out))
        if (entry !== 'cache') rmSync(join(out, entry), { recursive: true, force: true });
    const summary = {
        mergeBase: plan.mergeBase,
        head: plan.head,
        later: plan.later,
        lenses: plan.applied.map(({ lens, files }) => ({ lens: lens.name, points: lens.points.length, files })),
    };
    writeFileSync(join(out, 'plan.json'), `${JSON.stringify(summary, null, 2)}\n`);
    for (const entry of plan.applied) {
        const { lens, covered } = entry;
        const dir = join(out, lens.name);
        mkdirSync(dir, { recursive: true });
        const diff = annotatedDiff(root, plan.diffBase, plan.head, covered);
        writeFileSync(join(dir, 'diff.txt'), `${diff}\n`);
        writeFileSync(
            join(dir, 'brief.md'),
            brief(lens, entry.files, diff, {
                ...mode,
                owed: entry.owed,
                later: plan.later,
                claims: plan.claims,
                accepted: (mode.accepted ?? []).filter((finding) => finding.lens === lens.name),
            }),
        );
    }
    return summary;
}

const SCALE = `Every "not_followed" names its level and one sentence on what happens if the change ships as it is:
- "blocker": breaks something or is unsafe (a bug, lost data, a security hole, a rule of a checked principle broken). Must be fixed.
- "should_fix": works, but causes trouble later (a missing test, code in the wrong place, a principle broken). Must be fixed, or skipped with a written reason.
- "nice_to_have": naming, wording, small tidying. Never blocks.
Give the lowest level that is true; most findings are not blockers.`;

export function brief(
    lens,
    files,
    diff,
    { later = false, owed = [], final = false, skips = {}, claims = [], accepted = [] } = {},
) {
    const header = `You review one change through one lens: **${lens.title}**. You hold no rules of your own: answer only the numbered points below,
from the diff and, where a point needs it, the files the diff changes (read them; read nothing else).`;
    const points = `Points:
${lens.points.map((point) => `${point.n}. ${point.text}`).join('\n')}`;
    const covered = `Changed files covered by this lens:
${files.map((file) => `- ${file}`).join('\n')}`;
    if (final)
        return `${header}

This is the final pass before merge, over the whole change. Report ONLY blockers (breaks something or is unsafe: a bug, lost
data, a security hole, a rule of a checked principle broken). Answer every other finding "followed": earlier rounds settled them.
A point is a blocker only when the diff shows it; do not guess.
${
    accepted.length === 0
        ? ''
        : `
Earlier rounds accepted the author's reason to skip these should-fixes. Do not turn one into a blocker again: if a point below is the same
trouble, answer it "followed". Only when something in the code is NEW since that skip and makes it a blocker, answer "not_followed" and say
what is new in "what_is_new".
${accepted.map((finding) => `- ${finding.lens} point ${finding.point} (${finding.file ?? 'no file'}): ${finding.skip ?? ''}`).join('\n')}
`
}
${covered}

${points}

Reply with a single JSON object and nothing else:
{"points":[{"n":1,"verdict":"followed|not_followed|not_applicable","severity":"blocker","consequence":"one sentence","file":"path or null","line":123,"why":"one sentence","what_is_new":"only for a point an earlier round accepted a skip for: what is new in the code"}]}

The diff (new-file line numbers in the left column):

${diff}
`;
    if (later)
        return `${header}

This is a LATER round. Do not review the change again from scratch. The author pushed fixes for an earlier review.

A) Earlier findings still open (verify each; read the file at the place named):
${owed.length === 0 ? '(none for this lens)' : owed.map((finding) => `- id \`${finding.id}\` [${finding.severity}] ${finding.file ?? 'no file'}${finding.line ? `:${finding.line}` : ''}: ${finding.why}${skips[finding.id] ? `\n  The author skipped it: ${skips[finding.id]}` : ''}`).join('\n')}
   For each give "fixed" (the cause is gone), "not_fixed", or, only where the author gave a reason to skip, "skip_accepted" (the reason is true and
   the trouble it names is not worth a change now) or "skip_rejected". A blocker cannot be skipped.
B) New findings: ONLY a new "blocker", and ONLY on a line the diff below added. Anything else you notice stays unsaid.
C) The author says this push fixes: ${claims.length ? claims.map((id) => `\`${id}\``).join(', ') : '(nothing named)'}.
   Check every change in the diff below against those findings. A change that is not part of a claimed fix (a new feature, a refactor,
   more than the fix needs) is new code: list it in "beyond_fixes", and the whole change gets a full review again.
   What goes with a fix is part of it, never beyond it: its test, its picture and its record under docs/, its translations, the code that
   the picture script needs, and a helper that the fixed code calls and nothing else does.

${covered}

${points}
(these are the lens's points: use them to judge a new blocker; answer a point "followed" unless the diff below shows a blocker.)

Reply with a single JSON object and nothing else:
{"previous":[{"id":"...","status":"fixed|not_fixed|skip_accepted|skip_rejected","why":"one sentence"}],
 "points":[{"n":1,"verdict":"followed|not_followed|not_applicable","severity":"blocker","consequence":"one sentence","file":"path or null","line":123,"why":"one sentence"}],
 "beyond_fixes":[{"file":"path","line":123,"why":"one sentence"}]}

The diff since the last review (new-file line numbers in the left column):

${diff}
`;
    return `${header}

Answer each point with one of: "followed", "not_followed", "not_applicable". For every "not_followed" give its level, the file and the
line number in the new file (the number at the start of each diff line) and one sentence on why. A point is not followed only
when the diff shows it; do not guess.

${SCALE}

${covered}

${points}

Reply with a single JSON object and nothing else:
{"points":[{"n":1,"verdict":"followed|not_followed|not_applicable","severity":"blocker|should_fix|nice_to_have","consequence":"one sentence","file":"path or null","line":123,"why":"one sentence"}]}

The diff (new-file line numbers in the left column):

${diff}
`;
}

function main() {
    const args = process.argv.slice(2);
    const arg = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
    const root = resolve(arg('--root', process.cwd()));
    const plan = makePlan(root, arg('--base', 'origin/main'), arg('--head', 'HEAD'));
    const summary = writePlan(root, plan, resolve(root, arg('--out', '.review')));
    console.log(JSON.stringify(summary, null, 2));
}

if (import.meta.url === `file://${process.argv[1]}`) main();
