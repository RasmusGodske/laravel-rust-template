import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { filesWith, lineOf, problem, read } from '../lib/files.mjs';
import {
    KEYS_FILE,
    LIST_FILE,
    OLD_FILES,
    closestKey,
    decisionsOf,
    liveKeys,
    readList,
    withoutScreen,
} from '../lib/ux-decisions.mjs';

export const meta = {
    rule: 'R40',
    name: 'ux-decisions',
    summary:
        'the list of UX decisions is complete (every question described, every situation answered for every screen, no key renamed or lost without being retired), every page and dialog says which keys it rests on in a `UX decisions:` line (or that none are needed), and every key named exists; the pages that do not yet say it are on a list that only gets shorter',
    fix: 'add the `UX decisions: <key>, <key>` line to the page (a comment beside its purpose), or `UX decisions: none needed`; add a missing description or answer to the list; retire a key in `retiredKeys` instead of deleting it; run `npm run ux-decisions:keys` after adding a key. `npm run ux-decisions -- <key>` says what rests on a key',
};

const KEY = /^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$/;
const PAGES = ['resources/js/domain-components'];
const isPage = (file) => file.endsWith('PurePage.vue') || file.endsWith('Dialog.vue');

export function run(root) {
    const problems = [];
    if (!existsSync(join(root, LIST_FILE))) return problems;
    let list;
    try {
        list = readList(root);
    } catch (error) {
        return [problem(LIST_FILE, 1, `the list could not be read: ${error.message}`)];
    }
    const live = liveKeys(list);

    for (const [question, entry] of Object.entries(list.uxDecisions)) {
        for (const field of ['decides', 'covers', 'doesNotCover'])
            if (!String(entry[field] ?? '').trim())
                problems.push(
                    problem(
                        LIST_FILE,
                        1,
                        `the question \`${question}\` has no \`${field}\`: say what it decides, what it covers and what it does not`,
                    ),
                );
        for (const [situation, answer] of Object.entries(entry.situations ?? {})) {
            const key = `${question}.${situation}`;
            if (!KEY.test(key))
                problems.push(
                    problem(
                        LIST_FILE,
                        1,
                        `\`${key}\` is not a key: <question>.<situation>, lowercase words joined with hyphens`,
                    ),
                );
            if (!String(answer.when ?? '').trim())
                problems.push(problem(LIST_FILE, 1, `\`${key}\` says nothing about when it is the case`));
            for (const screen of list.screens)
                if (!String(answer.answers?.[screen] ?? '').trim())
                    problems.push(problem(LIST_FILE, 1, `\`${key}\` has no answer for the screen \`${screen}\``));
            if (Object.values(answer.answers ?? {}).includes(situation))
                problems.push(
                    problem(
                        LIST_FILE,
                        1,
                        `\`${key}\` names its own answer: a key names the question and the situation, never the answer`,
                    ),
                );
        }
    }

    // A key is never lost, renamed or reused: every key there has ever been is live or retired.
    const known = existsSync(join(root, KEYS_FILE)) ? JSON.parse(readFileSync(join(root, KEYS_FILE), 'utf8')) : [];
    for (const key of known)
        if (!live.includes(key) && !list.retiredKeys.includes(key))
            problems.push(
                problem(
                    KEYS_FILE,
                    1,
                    `\`${key}\` is gone from the list without being retired: put it in \`retiredKeys\``,
                ),
            );
    for (const key of live)
        if (!known.includes(key))
            problems.push(
                problem(KEYS_FILE, 1, `\`${key}\` is not in ${KEYS_FILE}: run \`npm run ux-decisions:keys\``),
            );
    for (const key of list.retiredKeys)
        if (live.includes(key))
            problems.push(
                problem(LIST_FILE, 1, `\`${key}\` is retired and also on the list: a retired key is never used again`),
            );

    const old = existsSync(join(root, OLD_FILES)) ? JSON.parse(readFileSync(join(root, OLD_FILES), 'utf8')).files : [];
    const pages = PAGES.flatMap((dir) => filesWith(root, dir, ['.vue'])).filter(isPage);
    for (const file of pages) {
        const text = read(root, file);
        const said = decisionsOf(text);
        if (said === null) {
            if (!old.includes(file))
                problems.push(
                    problem(
                        file,
                        1,
                        'the page does not say which UX decisions it rests on: a `UX decisions:` line in a comment beside its purpose (or `UX decisions: none needed`)',
                    ),
                );
            continue;
        }
        if (old.includes(file))
            problems.push(
                problem(
                    file,
                    1,
                    `the page says its UX decisions now: take it off ${OLD_FILES}, which only gets shorter`,
                ),
            );
        for (const key of said.keys) {
            if (
                !live.includes(withoutScreen(key)) ||
                !(key === withoutScreen(key) || list.screens.includes(key.split('@')[1]))
            )
                problems.push(
                    problem(file, 1, `\`${key}\` is not a UX decision (the closest is \`${closestKey(key, live)}\`)`),
                );
        }
    }
    for (const file of old)
        if (!existsSync(join(root, file)))
            problems.push(problem(OLD_FILES, 1, `\`${file}\` is listed but does not exist: take it off the list`));

    // A shared component is told which decision it is used for; the type checks it, this reads a key written as an attribute too.
    for (const file of filesWith(root, 'resources/js', ['.vue'])) {
        const text = read(root, file);
        for (const match of text.matchAll(/(?<![:\w-])ux-decision="([^"]+)"/g))
            if (!live.includes(withoutScreen(match[1])))
                problems.push(
                    problem(
                        file,
                        lineOf(text, match.index),
                        `\`${match[1]}\` is not a UX decision (the closest is \`${closestKey(match[1], live)}\`)`,
                    ),
                );
    }
    return problems;
}
