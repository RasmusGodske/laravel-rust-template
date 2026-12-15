import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { problem } from '../lib/files.mjs';

export const meta = {
    rule: 'R36',
    name: 'restore-drills',
    summary:
        'a project that runs in production (restore-drills.json says so) has tried a restore within the interval it states: the last recorded drill is not older than `interval_days`',
    fix: 'try a restore as docs/deploy.md describes, then add a drill (date, who, result) to restore-drills.json',
};

const FILE = 'restore-drills.json';

/** Today, as a date: tests set `CHECK_TODAY`. */
function today() {
    return new Date(process.env.CHECK_TODAY ?? Date.now()).toISOString().slice(0, 10);
}

function daysBetween(from, to) {
    return Math.floor((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function run(root) {
    const path = join(root, FILE);
    if (!existsSync(path))
        return [problem(FILE, 1, 'is missing: say how often a restore is tried and when it last was')];
    let record;
    try {
        record = JSON.parse(readFileSync(path, 'utf8'));
    } catch {
        return [problem(FILE, 1, 'is not valid JSON')];
    }
    const problems = [];
    if (!Number.isInteger(record.interval_days) || record.interval_days < 1)
        problems.push(problem(FILE, 1, 'has no `interval_days`: how many days may pass between two restore drills'));
    for (const [index, drill] of (record.drills ?? []).entries()) {
        const at = `drill ${index + 1}`;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(drill?.date ?? '')) problems.push(problem(FILE, 1, `${at} has no date`));
        for (const field of ['by', 'result'])
            if (!String(drill?.[field] ?? '').trim()) problems.push(problem(FILE, 1, `${at} has no \`${field}\``));
    }
    // A template or a project that is not deployed yet has nothing to restore: the check only starts when `in_use` is true.
    if (record.in_use !== true || problems.length) return problems;
    const dates = (record.drills ?? []).map((drill) => drill.date).sort();
    const last = dates.at(-1) ?? record.started;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(last ?? ''))
        return [problem(FILE, 1, 'is in use but has no drill and no `started` date to count from')];
    const age = daysBetween(last, today());
    if (age > record.interval_days)
        problems.push(
            problem(
                FILE,
                1,
                `the last restore drill was ${age} days ago (${last}); the limit is ${record.interval_days}: try a restore and record it`,
            ),
        );
    return problems;
}
