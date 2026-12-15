import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { problem } from '../lib/files.mjs';

export const meta = {
    rule: 'R29',
    name: 'known-errors',
    summary:
        'every known error (known-errors.json) says what it matches, why it is left, who acts and until when, and once the date has passed the build fails and the error alerts again',
    fix: 'fix the error and remove its entry, or renew it with a new reason and a later `until` date (YYYY-MM-DD)',
};

const FILE = 'known-errors.json';

/** Today, as a date: tests set `CHECK_TODAY`. */
function today() {
    return new Date(process.env.CHECK_TODAY ?? Date.now()).toISOString().slice(0, 10);
}

export function run(root) {
    const path = join(root, FILE);
    if (!existsSync(path)) return [];
    let list;
    try {
        list = JSON.parse(readFileSync(path, 'utf8'));
    } catch {
        return [problem(FILE, 1, 'is not valid JSON: it must be a list of known errors')];
    }
    if (!Array.isArray(list)) return [problem(FILE, 1, 'must be a list of known errors')];
    const now = today();
    const problems = [];
    list.forEach((entry, index) => {
        const at = `known error ${index + 1} (${entry?.contains ?? 'no text'})`;
        for (const field of ['contains', 'why', 'who'])
            if (!String(entry?.[field] ?? '').trim()) problems.push(problem(FILE, 1, `${at} has no \`${field}\``));
        if (!/^\d{4}-\d{2}-\d{2}$/.test(entry?.until ?? '')) problems.push(problem(FILE, 1, `${at} has no end date`));
        else if (entry.until < now)
            problems.push(
                problem(FILE, 1, `${at} ended on ${entry.until}: fix it, or renew it with a new reason and date`),
            );
    });
    return problems;
}
