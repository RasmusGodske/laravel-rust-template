import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { problem, read } from '../lib/files.mjs';
import { pipelineIsPullRequestOnly } from '../lib/pipeline.mjs';

export const meta = {
    rule: 'R30',
    name: 'secret-scanner',
    summary:
        'the pipeline runs a secret scanner on every pull request and push, and every allowlist entry of its config says why',
    fix: 'restore the scan step in .github/workflows/ci.yml (`security-tools.sh gitleaks`) and give each allowlist entry in .gitleaks.toml a comment line naming its reason',
};

export function run(root) {
    const problems = [];
    const ci = '.github/workflows/ci.yml';
    if (!existsSync(join(root, ci))) return [problem(ci, 1, 'is missing: nothing scans for secrets')];
    const text = read(root, ci);
    // A repository whose pipeline runs on pull requests only (`"pipeline": "pull_request_only"` in `.github/repository-settings.json`) scans every change in the pull request that brings it.
    if (pipelineIsPullRequestOnly(root)) {
        if (!/pull_request:/.test(text))
            problems.push(problem(ci, 1, 'must run on `pull_request` so every change is scanned'));
    } else if (!/pull_request:/.test(text) || !/push:/.test(text))
        problems.push(problem(ci, 1, 'must run on `pull_request` and on `push` so every change is scanned'));
    if (!/security-tools\.sh\s+gitleaks/.test(text))
        problems.push(problem(ci, 1, 'has no step that runs the secret scanner (`security-tools.sh gitleaks`)'));
    const config = '.gitleaks.toml';
    if (!existsSync(join(root, config))) return [...problems, problem(config, 1, 'is missing')];
    const lines = read(root, config).split('\n');
    lines.forEach((line, index) => {
        if (!/^\s*(paths|regexes|stopwords|commits)\s*=/.test(line)) return;
        const before = lines.slice(Math.max(0, index - 3), index).join('\n');
        if (!/^\s*#.*\S/m.test(before))
            problems.push(problem(config, index + 1, 'an allowlist entry needs a comment above it that says why'));
    });
    return problems;
}
