import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createContext, runInContext } from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';

export const LIST_FILE = 'resources/js/stock-components/ux-decisions/uxDecisions.ts';
export const KEYS_FILE = 'harness/ux-decisions/keys.json';
export const OLD_FILES = 'harness/ux-decisions/old-files.json';

/** The list of UX decisions as data, read from its TypeScript file (types stripped, nothing else run). */
export function readList(root) {
    const text = readFileSync(join(root, LIST_FILE), 'utf8');
    const emit = process.emitWarning;
    process.emitWarning = () => {};
    let stripped;
    try {
        stripped = stripTypeScriptTypes(text);
    } finally {
        process.emitWarning = emit;
    }
    const code = `${stripped.replace(/^export /gm, '')}\n;({ screens, uxDecisions, retiredKeys })`;
    return runInContext(code, createContext({}));
}

/** Every live key, `<question>.<situation>`. */
export function liveKeys(list) {
    return Object.entries(list.uxDecisions).flatMap(([question, entry]) =>
        Object.keys(entry.situations).map((situation) => `${question}.${situation}`),
    );
}

/** What a page says it rests on: the keys of its `UX decisions:` line, or `none` when it says none needed, or `null` when it says nothing. */
export function decisionsOf(source) {
    for (const block of source.matchAll(/<!--([\s\S]*?)-->/g)) {
        const line = /^[ \t]*UX decisions:[ \t]*(.+?)[ \t]*$/m.exec(block[1]);
        if (!line) continue;
        if (/^none needed\b/i.test(line[1])) return { none: true, keys: [] };
        return {
            none: false,
            keys: line[1]
                .split(',')
                .map((key) => key.trim())
                .filter(Boolean),
        };
    }
    return null;
}

/** The key without its `@screen`. */
export const withoutScreen = (key) => key.split('@')[0];

/** The live key that shares the most with an unknown one, to say what was probably meant. */
export function closestKey(unknown, live) {
    const score = (key) => {
        let n = 0;
        while (n < key.length && n < unknown.length && key[n] === unknown[n]) n++;
        return n;
    };
    return [...live].sort((a, b) => score(b) - score(a))[0];
}
