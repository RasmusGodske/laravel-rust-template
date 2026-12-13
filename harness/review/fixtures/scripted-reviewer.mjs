#!/usr/bin/env node
// A stand-in for the model, for tests: reads a brief on stdin and answers the way a careful reviewer would for
// one known mistake. It counts how often it is called in the file named by REVIEWER_CALLS.
import { appendFileSync, readFileSync } from 'node:fs';

const brief = readFileSync(0, 'utf8');
if (process.env.REVIEWER_CALLS) appendFileSync(process.env.REVIEWER_CALLS, 'call\n');
const lens = /through one lens: \*\*(.+?)\*\*/.exec(brief)?.[1] ?? '';
const numbers = [...brief.matchAll(/^(\d+)\. /gm)].map((match) => Number(match[1]));
const points = numbers.map((n) => ({ n, verdict: 'followed', file: null, line: null, why: '' }));
if (lens === 'Acting on behalf') {
    // Point 3: an entry point that writes itself instead of calling the on-behalf service.
    let file = null;
    for (const line of brief.split('\n')) {
        const header = /^FILE (.+)$/.exec(line);
        if (header) file = header[1];
        const added = /^\s*(\d+) \+.*create!\(/.exec(line);
        if (added && file) {
            const point = points.find((candidate) => candidate.n === 3);
            Object.assign(point, {
                verdict: 'not_followed',
                file,
                line: Number(added[1]),
                why: 'the handler writes with create! instead of calling the on-behalf service',
            });
            break;
        }
    }
}
process.stdout.write(JSON.stringify({ points }));
