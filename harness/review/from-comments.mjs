#!/usr/bin/env node
/**
 * Reads the comments of a pull request (the JSON of `gh api .../issues/N/comments`) and writes what a later round needs, with no model:
 *   previous.json  the state inside the newest review comment the workflow itself posted (github-actions[bot]), or nothing
 *   skips.json     the reasons the pull request's author gave for skipping findings (`skip <id>: <reason>`)
 *
 * Usage: node harness/review/from-comments.mjs <comments.json> <author-login> <out-dir>
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseSkips, readState } from './rounds.mjs';

export function fromComments(comments, author) {
    const posted = comments.filter((comment) => comment.user?.login === 'github-actions[bot]');
    let previous = null;
    for (const comment of posted) previous = readState(comment.body) ?? previous;
    const skips = parseSkips(
        comments.filter((comment) => comment.user?.login === author).map((comment) => comment.body),
    );
    return { previous, skips };
}

function main() {
    const [file, author, out] = process.argv.slice(2);
    const { previous, skips } = fromComments(JSON.parse(readFileSync(file, 'utf8')), author);
    mkdirSync(out, { recursive: true });
    if (previous) writeFileSync(join(out, 'previous.json'), `${JSON.stringify(previous)}\n`);
    writeFileSync(join(out, 'skips.json'), `${JSON.stringify(skips)}\n`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
