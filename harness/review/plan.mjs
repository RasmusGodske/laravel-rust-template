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
    const files = git(root, ['diff', '--name-only', '--diff-filter=ACMR', mergeBase, head])
        .split('\n')
        .filter((file) => file && !NOT_REVIEWED.some((pattern) => pattern.test(file)))
        .sort();
    return { mergeBase, files };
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

export function makePlan(root, base, head) {
    const { mergeBase, files } = changeOf(root, base, head);
    const lenses = loadLenses(root);
    const applied = [];
    for (const lens of lenses) {
        const patterns = lens.triggers.map(globToRegExp);
        const covered = files.filter((file) => patterns.some((pattern) => pattern.test(file)));
        if (covered.length > 0) applied.push({ lens, files: covered });
    }
    return { mergeBase, head: git(root, ['rev-parse', head]).trim(), files, applied };
}

export function writePlan(root, plan, out) {
    // The plan is rewritten each time; the kept answers (`cache/`) stay, so the same commit gives the same findings.
    mkdirSync(out, { recursive: true });
    for (const entry of readdirSync(out))
        if (entry !== 'cache') rmSync(join(out, entry), { recursive: true, force: true });
    const summary = {
        mergeBase: plan.mergeBase,
        head: plan.head,
        lenses: plan.applied.map(({ lens, files }) => ({ lens: lens.name, points: lens.points.length, files })),
    };
    writeFileSync(join(out, 'plan.json'), `${JSON.stringify(summary, null, 2)}\n`);
    for (const { lens, files } of plan.applied) {
        const dir = join(out, lens.name);
        mkdirSync(dir, { recursive: true });
        const diff = annotatedDiff(root, plan.mergeBase, plan.head, files);
        writeFileSync(join(dir, 'diff.txt'), `${diff}\n`);
        writeFileSync(join(dir, 'brief.md'), brief(lens, files, diff));
    }
    return summary;
}

export function brief(lens, files, diff) {
    return `You review one change through one lens: **${lens.title}**. You hold no rules of your own: answer only the numbered points below,
from the diff and, where a point needs it, the files the diff changes (read them; read nothing else).

Answer each point with one of: "followed", "not_followed", "not_applicable". For every "not_followed" give the file and the
line number in the new file (the number at the start of each diff line) and one sentence on why. A point is not followed only
when the diff shows it; do not guess.

Changed files covered by this lens:
${files.map((file) => `- ${file}`).join('\n')}

Points:
${lens.points.map((point) => `${point.n}. ${point.text}`).join('\n')}

Reply with a single JSON object and nothing else:
{"points":[{"n":1,"verdict":"followed|not_followed|not_applicable","file":"path or null","line":123,"why":"one sentence"}]}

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
