import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { filesWith, problem, read } from '../lib/files.mjs';
import { PIPELINES } from '../lib/pipeline.mjs';

export const meta = {
    rule: 'R28',
    name: 'repository-settings',
    summary:
        'every check the repository requires on its default branch (.github/repository-settings.json) is a job that a workflow has, by that name',
    fix: 'rename the required check in .github/repository-settings.json to the job `name:` it means, or give the workflow the job; then run scripts/setup-repository.sh again',
};

const FILE = '.github/repository-settings.json';

/** The names a job shows as a check: its `name:`, else its key. */
export function jobNames(root) {
    const names = new Set();
    for (const file of filesWith(root, '.github/workflows', ['.yml', '.yaml'])) {
        let workflow;
        try {
            workflow = parse(read(root, file));
        } catch {
            continue;
        }
        for (const [key, job] of Object.entries(workflow?.jobs ?? {})) names.add(String(job?.name ?? key));
    }
    return names;
}

export function run(root) {
    if (!existsSync(join(root, FILE))) return [];
    let settings;
    try {
        settings = JSON.parse(read(root, FILE));
    } catch (error) {
        return [problem(FILE, 1, `is not valid JSON: ${error.message}`)];
    }
    if (settings.pipeline !== undefined && !PIPELINES.includes(settings.pipeline))
        return [problem(FILE, 1, `pipeline must be one of ${PIPELINES.join(', ')} (it is "${settings.pipeline}")`)];
    const required = settings.ruleset?.required_checks;
    if (!Array.isArray(required) || required.length === 0)
        return [problem(FILE, 1, 'ruleset.required_checks must list the checks the default branch requires')];
    const names = jobNames(root);
    return required
        .filter((check) => !names.has(check))
        .map((check) =>
            problem(
                FILE,
                1,
                `requires the check "${check}", which no workflow has as a job: nothing could ever pass it`,
            ),
        );
}
