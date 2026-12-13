import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { problem } from '../lib/files.mjs';

export const meta = {
    rule: 'R23',
    name: 'dependency-records',
    summary:
        'every direct dependency has a record in `dependencies.json` of why it is there and that it was checked, and every record is a real dependency',
    fix: 'add the dependency to `dependencies.json` with why it is needed and what was checked (licence, advisories, who maintains it), or delete the record of one that is gone',
};

const MANIFESTS_RUST = ['Cargo.toml', 'harness/syn-scan/Cargo.toml'];

/** The names a Cargo manifest depends on directly: its `[dependencies]`, `[dev-dependencies]` and `[build-dependencies]` tables. */
export function cargoDependencies(text) {
    const names = new Set();
    let inTable = false;
    for (const line of text.split('\n')) {
        const table = line.match(/^\[([^\]]+)\]\s*$/);
        if (table) {
            inTable = /^(?:dev-|build-)?dependencies$/.test(table[1]);
            continue;
        }
        const entry = line.match(/^([A-Za-z0-9_-]+)\s*=/);
        if (inTable && entry) names.add(entry[1]);
    }
    return names;
}

export function run(root) {
    const problems = [];
    const path = join(root, 'dependencies.json');
    if (!existsSync(path)) return [problem('dependencies.json', 1, 'there is no record of the direct dependencies')];
    let records;
    try {
        records = JSON.parse(readFileSync(path, 'utf8'));
    } catch (error) {
        return [problem('dependencies.json', 1, `is not valid JSON: ${error.message}`)];
    }
    const real = {};
    for (const manifest of MANIFESTS_RUST)
        if (existsSync(join(root, manifest)))
            real[manifest] = cargoDependencies(readFileSync(join(root, manifest), 'utf8'));
    if (existsSync(join(root, 'package.json'))) {
        const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
        real['package.json'] = new Set([
            ...Object.keys(pkg.dependencies ?? {}),
            ...Object.keys(pkg.devDependencies ?? {}),
            ...Object.keys(pkg.optionalDependencies ?? {}),
        ]);
    }
    for (const [manifest, names] of Object.entries(real)) {
        const recorded = records[manifest] ?? {};
        for (const name of names) {
            const record = recorded[name];
            if (!record)
                problems.push(problem('dependencies.json', 1, `${manifest} depends on ${name}, which has no record`));
            else if (!String(record.why ?? '').trim() || !String(record.checked ?? '').trim())
                problems.push(
                    problem(
                        'dependencies.json',
                        1,
                        `${manifest}: the record of ${name} needs both a "why" and a "checked"`,
                    ),
                );
        }
        for (const name of Object.keys(recorded))
            if (!names.has(name))
                problems.push(
                    problem(
                        'dependencies.json',
                        1,
                        `${manifest}: ${name} has a record but is not a dependency any more`,
                    ),
                );
    }
    for (const manifest of Object.keys(records))
        if (!(manifest in real))
            problems.push(
                problem('dependencies.json', 1, `${manifest} has records but is not a manifest of this project`),
            );
    return problems;
}
