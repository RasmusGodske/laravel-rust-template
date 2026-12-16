import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { problem } from '../lib/files.mjs';

export const meta = {
    rule: 'R33',
    name: 'personal-data-register',
    summary:
        'every place in the personal data register (`personal-data-register.json`) says what, why, for how long and what happens at the end, and has a step in both the deletion plan and the export plan, and no step is for a place that is not there',
    fix: 'add the missing entry to `personal-data-register.json` or the missing step (`## `key``) to `docs/deletion-plan.md` and `docs/export-plan.md`; remove a step whose place is gone',
};

const REGISTER = 'personal-data-register.json';
const PLANS = ['docs/deletion-plan.md', 'docs/export-plan.md'];

/** The keys a plan has a step for: its `## `key`` headings. */
export function planKeys(text) {
    return [...text.matchAll(/^##\s+`([^`]+)`\s*$/gm)].map((match) => match[1]);
}

export function run(root) {
    const path = join(root, REGISTER);
    if (!existsSync(path)) return [problem(REGISTER, 1, 'there is no personal data register')];
    let register;
    try {
        register = JSON.parse(readFileSync(path, 'utf8'));
    } catch (error) {
        return [problem(REGISTER, 1, `is not valid JSON: ${error.message}`)];
    }
    const problems = [];
    const places = register.places ?? {};
    for (const [key, place] of Object.entries(places))
        for (const field of ['section', 'what', 'purpose', 'retention', 'end'])
            if (!String(place?.[field] ?? '').trim())
                problems.push(problem(REGISTER, 1, `place \`${key}\` has no \`${field}\``));
    if (!Object.values(places).some((place) => place?.section === 'backups'))
        problems.push(
            problem(REGISTER, 1, 'there is no entry for backups: write their lifetime, or that there are none yet'),
        );
    for (const plan of PLANS) {
        if (!existsSync(join(root, plan))) {
            problems.push(problem(plan, 1, 'the plan is missing'));
            continue;
        }
        const keys = new Set(planKeys(readFileSync(join(root, plan), 'utf8')));
        for (const key of Object.keys(places))
            if (!keys.has(key)) problems.push(problem(plan, 1, `has no step for the register entry \`${key}\``));
        for (const key of keys)
            if (!(key in places))
                problems.push(problem(plan, 1, `has a step for \`${key}\`, which is not in the register`));
    }
    return problems;
}
