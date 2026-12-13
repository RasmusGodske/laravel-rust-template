import { filesWith, lineOf, problem, read } from '../lib/files.mjs';

export const meta = {
    rule: 'R22',
    name: 'workflow-actions',
    summary: 'workflows use only actions published by GitHub, because an organisation may allow nothing else',
    fix: 'replace the third-party action with a `run` step that installs or calls the tool',
};

const ALLOWED_OWNERS = ['actions', './'];

export function run(root) {
    const problems = [];
    for (const file of filesWith(root, '.github/workflows', ['.yml', '.yaml'])) {
        const text = read(root, file);
        for (const match of text.matchAll(/^\s*-?\s*uses:\s*['"]?([^\s'"#]+)/gm)) {
            const reference = match[1];
            if (ALLOWED_OWNERS.some((owner) => reference.startsWith(owner))) continue;
            problems.push(
                problem(
                    file,
                    lineOf(text, match.index),
                    `uses ${reference}, which is not published by GitHub: a workflow that uses it can fail to start at all`,
                ),
            );
        }
    }
    return problems;
}
