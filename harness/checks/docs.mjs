import { existsSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { frontmatter, lineOf, problem, read, walk } from '../lib/files.mjs';

export const meta = {
    rule: 'R1',
    name: 'docs',
    summary: 'every doc is reachable from the root README, has frontmatter, and every link in it resolves',
    fix: 'link the doc from a page that is reachable from README.md, add a `description` to its frontmatter, and fix or remove broken links',
};

/**
 * Files that are not docs of the project: licence text, the agents' own skill folders and test fixtures,
 * and the design-principle coverage files, which have their own format and their own check (`npx design-principles coverage`).
 */
const NOT_DOCS = [
    /^LICENSE/,
    /^\.agents\//,
    /^\.claude\//,
    /^harness\/fixtures\//,
    /^CLAUDE\.md$/,
    /^\.github\//,
    /^design-principle-coverage\//,
];
/** Docs that need no frontmatter: the entry points. */
const NO_FRONTMATTER = new Set(['README.md', 'AGENTS.md']);

export function run(root) {
    const problems = [];
    if (!existsSync(join(root, 'README.md'))) return [problem('README.md', 0, 'the root README is missing')];
    const docs = walk(root).filter((file) => file.endsWith('.md') && !NOT_DOCS.some((pattern) => pattern.test(file)));
    const links = new Map();
    for (const doc of docs) {
        const text = read(root, doc);
        if (!NO_FRONTMATTER.has(doc)) {
            const data = frontmatter(text);
            if (!data || typeof data.description !== 'string' || data.description.trim() === '')
                problems.push(problem(doc, 1, 'no frontmatter with a description'));
        }
        const targets = [];
        for (const match of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
            const target = match[1].split('#')[0];
            if (!target || /^[a-z]+:/.test(target)) continue;
            const resolved = normalize(join(dirname(doc), target));
            targets.push(resolved);
            if (!existsSync(join(root, resolved)))
                problems.push(problem(doc, lineOf(text, match.index), `the link to ${target} does not resolve`));
        }
        links.set(doc, targets);
    }
    const reached = new Set(['README.md']);
    const queue = ['README.md'];
    while (queue.length > 0) {
        for (const target of links.get(queue.shift()) ?? []) {
            if (!reached.has(target) && links.has(target)) {
                reached.add(target);
                queue.push(target);
            }
        }
    }
    for (const doc of docs)
        if (!reached.has(doc))
            problems.push(problem(doc, 0, 'not reachable from the root README: link it from a doc that is'));
    return problems;
}
