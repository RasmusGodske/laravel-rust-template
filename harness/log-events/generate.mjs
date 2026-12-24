#!/usr/bin/env node
/**
 * The list of every log event, read from the code: `node harness/log-events/generate.mjs` writes docs/log-events.md; the check `log-events` fails when that file
 * is not what this would write, so the list is never written by hand.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { filesWith, lineOf, read, stripRustComments } from '../lib/files.mjs';

export const LIST = 'docs/log-events.md';
/** Where the macro itself lives: the one place that calls `tracing` directly. */
export const MACRO_MODULE = 'src/modules/support/modules/runtime/modules/log_event/';

const CALL = /(?:crate::)?log_event!\(\s*(\w+)\s*,\s*"([^"]*)"/g;

/** The module a file belongs to: the first folder under `src/modules`, then each `modules/<name>` below it. */
export function moduleOf(file) {
    const parts = file.replace(/^src\/modules\//, '').split('/');
    let name = parts[0];
    for (let i = 1; parts[i] === 'modules' && parts[i + 1]; i += 2) name = parts[i + 1];
    return name;
}

/** The text of a call from its opening parenthesis to the matching one (strings kept whole). */
function callText(text, open) {
    let depth = 0;
    let inString = false;
    for (let i = open; i < text.length; i += 1) {
        const char = text[i];
        if (inString) {
            if (char === '\\') i += 1;
            else if (char === '"') inString = false;
        } else if (char === '"') inString = true;
        else if (char === '(') depth += 1;
        else if (char === ')' && --depth === 0) return text.slice(open, i + 1);
    }
    return text.slice(open);
}

/** Every `log_event!` of the code: its level, its name, where it is and the module it is written in. */
export function collect(root) {
    const events = [];
    for (const file of filesWith(root, 'src', ['.rs'])) {
        if (file.startsWith(MACRO_MODULE)) continue;
        const text = stripRustComments(read(root, file));
        for (const match of text.matchAll(CALL)) {
            const open = text.indexOf('(', match.index);
            events.push({
                level: match[1],
                name: match[2],
                file,
                line: lineOf(text, match.index),
                module: moduleOf(file),
                call: callText(text, open),
            });
        }
    }
    return events.sort((a, b) => a.name.localeCompare(b.name) || a.file.localeCompare(b.file));
}

export function render(events) {
    const rows = events.map((event) => `| \`${event.name}\` | ${event.level} | \`${event.file}\` |`);
    return `---
description: Every log event of the app, generated from the code by \`npm run log-events:generate\`; never written by hand.
---

# Log events

Generated from every \`log_event!\` in \`src/\`: do not edit. A line is named \`<module>.<what_happened>\`, takes its details as fields, and is written only with the macro of the
[log_event module](../src/modules/support/modules/runtime/modules/log_event/README.md).

| Event | Level | Written in |
| --- | --- | --- |
${rows.join('\n')}
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const root = process.cwd();
    writeFileSync(join(root, LIST), render(collect(root)));
    console.log(`Wrote ${LIST}.`);
}
