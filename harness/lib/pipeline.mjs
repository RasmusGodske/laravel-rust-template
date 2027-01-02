import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The values of `pipeline` in `.github/repository-settings.json`: the pipeline runs on push and on a schedule as well (the default), or on pull requests only. */
export const PIPELINES = ['full', 'pull_request_only'];

/**
 * Whether the repository says its pipeline runs on pull requests only (`"pipeline": "pull_request_only"` in `.github/repository-settings.json`), as a private repository with
 * few free minutes does after trimming its workflows. The checks that assume a push run or a schedule then do not ask for one; a release is made from a full run started by hand.
 */
export function pipelineIsPullRequestOnly(root) {
    const path = join(root, '.github/repository-settings.json');
    if (!existsSync(path)) return false;
    try {
        return JSON.parse(readFileSync(path, 'utf8')).pipeline === 'pull_request_only';
    } catch {
        return false;
    }
}
