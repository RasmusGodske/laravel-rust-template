import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { filesWith, lineOf, problem, read } from '../lib/files.mjs';
import { rustFacts } from '../lib/rust-facts.mjs';

export const meta = {
    rule: 'R10',
    name: 'suppressions',
    summary: 'every suppression carries a reason, and the suppression lists only shrink',
    fix: 'write the reason (`reason = "..."`, `-- reason`), or remove the suppression and fix the cause; never raise a count in suppressions.json',
};

const LIST = 'suppressions.json';

export function countSuppressions(root) {
    const counts = { rust_allow: 0, eslint_disable: 0, ts_comment: 0 };
    const problems = [];
    for (const [file, facts] of rustFacts(root, ['src', 'tests', 'database'])) {
        for (const attr of facts.all_attrs ?? []) {
            if (attr.name !== 'allow' && attr.name !== 'expect') continue;
            counts.rust_allow += 1;
            if (!/reason\s*=\s*"[^"]{3,}"/.test(attr.tokens))
                problems.push(problem(file, attr.line, `\`#[${attr.name}(...)]\` has no \`reason = "..."\``));
        }
    }
    const frontend = filesWith(root, 'resources', ['.ts', '.vue', '.js', '.mjs'])
        .concat(filesWith(root, 'harness', ['.ts', '.vue', '.js', '.mjs']))
        // The registry's own copies and the tests' fixture strings only mention the words.
        .filter(
            (file) =>
                !file.startsWith('resources/js/stock-components/') &&
                !/\.(test\.mjs|vitest\.ts)$/.test(file) &&
                file !== 'harness/lib/fixture.mjs',
        );
    for (const file of frontend) {
        const text = read(root, file);
        for (const match of text.matchAll(/eslint-disable(?:-next-line|-line)?([^\n]*)/g)) {
            // Only a comment is a directive: the word inside prose or a string is not.
            const lineStart = text.slice(text.lastIndexOf('\n', match.index) + 1, match.index);
            if (!/(\/\/|\/\*|<!--)\s*$/.test(lineStart)) continue;
            counts.eslint_disable += 1;
            if (!/\s--\s+\S{3,}/.test(match[1]))
                problems.push(problem(file, lineOf(text, match.index), 'an eslint-disable without `-- reason`'));
        }
        for (const match of text.matchAll(/@ts-(ignore|expect-error|nocheck)([^\n]*)/g)) {
            if (!/(\/\/|\/\*)\s*$/.test(text.slice(text.lastIndexOf('\n', match.index) + 1, match.index))) continue;
            counts.ts_comment += 1;
            if (match[1] === 'ignore' || !/\S{3,}/.test(match[2]))
                problems.push(
                    problem(
                        file,
                        lineOf(text, match.index),
                        `@ts-${match[1]} without a reason (and prefer @ts-expect-error)`,
                    ),
                );
        }
    }
    return { counts, problems };
}

export function run(root) {
    const { counts, problems } = countSuppressions(root);
    if (!existsSync(join(root, LIST))) return [...problems, problem(LIST, 0, 'the suppression list is missing')];
    const listed = JSON.parse(readFileSync(join(root, LIST), 'utf8'));
    for (const [kind, count] of Object.entries(counts)) {
        const allowed = listed[kind];
        if (allowed === undefined) problems.push(problem(LIST, 0, `no entry for ${kind}`));
        else if (count > allowed)
            problems.push(
                problem(
                    LIST,
                    0,
                    `${kind}: ${count} suppressions, the list allows ${allowed}. A suppression list may only shrink: remove one`,
                ),
            );
        else if (count < allowed)
            problems.push(
                problem(
                    LIST,
                    0,
                    `${kind}: ${count} suppressions, the list says ${allowed}: lower the list to ${count}`,
                ),
            );
    }
    // In a pull request the list may not grow against its base.
    const base = process.env.SUPPRESSIONS_BASE_FILE;
    if (base && existsSync(base)) {
        // A base without the file (the first change on an empty main) leaves nothing to compare with.
        const baseText = readFileSync(base, 'utf8').trim();
        const before = baseText ? JSON.parse(baseText) : {};
        for (const [kind, allowed] of Object.entries(listed)) {
            if (before[kind] !== undefined && allowed > before[kind])
                problems.push(problem(LIST, 0, `${kind} grew from ${before[kind]} to ${allowed} in this change`));
        }
    }
    return problems;
}
