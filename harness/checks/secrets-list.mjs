import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { filesWith, problem, read } from '../lib/files.mjs';

export const meta = {
    rule: 'R29',
    name: 'secrets-list',
    summary:
        'every secret or setup value a workflow, `.env.example` or the configuration asks for is on secrets.json, and nothing on it is unused',
    fix: 'add the missing name to secrets.json (what for, where it lives, used by, secret, rotate), or remove the entry nothing asks for (or mark it `external` with the reason when it lives only at the provider)',
};

const FILE = 'secrets.json';
/** Provided by the platform to every run; nobody sets it. */
const BUILT_IN = new Set(['GITHUB_TOKEN']);

/** Every name something in the repository asks for, with a place to point at. */
export function asked(root) {
    const names = new Map();
    const add = (name, where) => {
        if (!BUILT_IN.has(name) && !names.has(name)) names.set(name, where);
    };
    for (const file of filesWith(root, '.github/workflows', ['.yml', '.yaml']))
        for (const match of read(root, file).matchAll(/\b(?:secrets|vars)\.([A-Za-z_][A-Za-z0-9_]*)/g))
            add(match[1], file);
    if (existsSync(join(root, '.env.example')))
        for (const match of read(root, '.env.example').matchAll(/^#?\s*([A-Z][A-Z0-9_]*)=/gm))
            add(match[1], '.env.example');
    for (const file of filesWith(root, 'src', ['.rs']))
        for (const match of read(root, file).matchAll(
            // `#[env("X")]` on a config field, `environment_name: "X"` in a declared setting, `env.get::<T>("X")` in a service provider.
            /#\[env\(\s*"([A-Z][A-Z0-9_]*)"|environment_name:\s*"([A-Z][A-Z0-9_]*)"|\benv\s*\.get::<[A-Za-z]+>\(\s*"([A-Z][A-Z0-9_]*)"/g,
        ))
            add(match[1] ?? match[2] ?? match[3], file);
    return names;
}

export function run(root) {
    if (!existsSync(join(root, FILE))) return [problem(FILE, 1, 'is missing: list every secret and setup value')];
    let list;
    try {
        list = JSON.parse(read(root, FILE));
    } catch (error) {
        return [problem(FILE, 1, `is not valid JSON: ${error.message}`)];
    }
    const entries = list.entries ?? {};
    const problems = [];
    if (typeof list.naming_order !== 'string' || !list.naming_order)
        problems.push(problem(FILE, 1, 'must state its naming order in `naming_order`'));
    for (const [name, entry] of Object.entries(entries)) {
        for (const field of ['what_for', 'where_it_lives', 'used_by', 'rotate'])
            if (typeof entry?.[field] !== 'string' || !entry[field])
                problems.push(problem(FILE, 1, `\`${name}\` has no \`${field}\``));
        if (typeof entry?.secret !== 'boolean')
            problems.push(problem(FILE, 1, `\`${name}\` must say whether it is secret (\`secret\`: true or false)`));
    }
    const wanted = asked(root);
    for (const [name, where] of wanted)
        if (!(name in entries))
            problems.push(problem(where, 1, `asks for \`${name}\`, which is not on ${FILE}: add an entry for it`));
    for (const [name, entry] of Object.entries(entries))
        if (!wanted.has(name) && !entry?.external)
            problems.push(
                problem(
                    FILE,
                    1,
                    `\`${name}\` is listed but nothing asks for it: remove it, or mark it \`external\` with why`,
                ),
            );
    return problems;
}
