import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { frontmatter, problem, read } from '../lib/files.mjs';

export const meta = {
    rule: 'R27',
    name: 'recipes',
    summary:
        'the template has a semantic version that the changelog and `template-origin.json` agree on, and every recipe is complete: README with its version, needs, conflicts, tools and human steps, steps, tests and a changelog that agrees, listed in the recipes index',
    fix: 'keep the top entry of CHANGELOG.md equal to `template.version` in template-origin.json, and give each `recipes/<name>/` a README with front matter, steps.md, a tests/ folder with a test and a CHANGELOG.md whose newest entry is the README`s version',
};

const SEMVER = /^\d+\.\d+\.\d+$/;
const FIELDS = ['version', 'needs', 'conflicts-with', 'tools', 'human-steps'];

/** The newest version a changelog names: the first `## X.Y.Z` heading. */
export function newestVersion(text) {
    return text.match(/^## v?(\d+\.\d+\.\d+)/m)?.[1];
}

export function run(root) {
    const problems = [];
    const origin = join(root, 'template-origin.json');
    let originVersion;
    if (!existsSync(origin))
        problems.push(problem('template-origin.json', 1, 'is missing: a project records which template it came from'));
    else {
        let parsed;
        try {
            parsed = JSON.parse(read(root, 'template-origin.json'));
        } catch (error) {
            parsed = null;
            problems.push(problem('template-origin.json', 1, `is not valid JSON: ${error.message}`));
        }
        if (parsed) {
            originVersion = parsed.template?.version;
            if (!SEMVER.test(originVersion ?? ''))
                problems.push(problem('template-origin.json', 1, 'template.version is not a semantic version'));
            if (!parsed.template || !('repository' in parsed.template))
                problems.push(
                    problem(
                        'template-origin.json',
                        1,
                        'template.repository is missing (null until the template has a home)',
                    ),
                );
            if (!parsed.recipes || typeof parsed.recipes !== 'object' || Array.isArray(parsed.recipes))
                problems.push(
                    problem('template-origin.json', 1, 'recipes must be an object of recipe name to applied version'),
                );
        }
    }
    if (!existsSync(join(root, 'CHANGELOG.md'))) problems.push(problem('CHANGELOG.md', 1, 'is missing'));
    else if (originVersion && newestVersion(read(root, 'CHANGELOG.md')) !== originVersion)
        problems.push(
            problem('CHANGELOG.md', 1, `its newest entry is not ${originVersion}, the version in template-origin.json`),
        );

    const dir = join(root, 'recipes');
    if (!existsSync(dir)) return problems;
    const index = existsSync(join(dir, 'README.md')) ? read(root, 'recipes/README.md') : '';
    const names = readdirSync(dir).filter((name) => statSync(join(dir, name)).isDirectory());
    for (const name of names) {
        const at = (file) => `recipes/${name}/${file}`;
        if (!existsSync(join(dir, name, 'README.md'))) {
            problems.push(problem(at('README.md'), 1, 'is missing'));
            continue;
        }
        const front = frontmatter(read(root, at('README.md'))) ?? {};
        for (const field of FIELDS)
            if (!(field in front)) problems.push(problem(at('README.md'), 1, `front matter has no \`${field}\``));
        if (front.version && !SEMVER.test(String(front.version)))
            problems.push(problem(at('README.md'), 1, 'version is not a semantic version'));
        for (const field of ['needs', 'conflicts-with'])
            for (const other of Object.keys(front[field] ?? {}))
                if (!names.includes(other))
                    problems.push(problem(at('README.md'), 1, `${field} names ${other}, which is not a recipe here`));
        if (!existsSync(join(dir, name, 'steps.md'))) problems.push(problem(at('steps.md'), 1, 'is missing'));
        const tests = join(dir, name, 'tests');
        if (!existsSync(tests) || readdirSync(tests, { recursive: true }).length === 0)
            problems.push(problem(at('tests/'), 1, 'has no test: a recipe proves itself'));
        if (!existsSync(join(dir, name, 'CHANGELOG.md'))) problems.push(problem(at('CHANGELOG.md'), 1, 'is missing'));
        else if (front.version && newestVersion(read(root, at('CHANGELOG.md'))) !== String(front.version))
            problems.push(
                problem(at('CHANGELOG.md'), 1, `its newest entry is not ${front.version}, the version in the README`),
            );
        if (!index.includes(`(${name}/README.md)`))
            problems.push(problem('recipes/README.md', 1, `does not list ${name}`));
    }
    return problems;
}
