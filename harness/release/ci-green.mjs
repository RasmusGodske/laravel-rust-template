// Whether the commit to be released has a full CI run that was green. The release reads the runs of the workflow `CI` for the commit and takes the newest one that
// was a full run: started by a push to the default branch, or by hand (`workflow_dispatch`, every job of the workflow). A run for a pull request is not one: it ran on
// the merge of the branch with what the default branch was then, not on this commit. A repository whose pipeline runs on pull requests only can still release,
// after a person has run CI by hand on the commit.
//   gh run list --workflow CI --commit "$SHA" --json conclusion,event,createdAt > runs.json
//   node harness/release/ci-green.mjs runs.json      exits 0 when the commit is green, 1 (saying why) when it is not
import { readFileSync } from 'node:fs';

export const FULL_RUN_EVENTS = ['push', 'workflow_dispatch'];

/** `{ green, reason }` for the runs of one commit, from `gh run list --json conclusion,event,createdAt`. */
export function verdict(runs) {
    const full = runs
        .filter((run) => FULL_RUN_EVENTS.includes(run.event))
        .sort((a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')));
    if (full.length === 0)
        return {
            green: false,
            reason: 'CI has no full run on this commit (a run for a pull request does not count): run the CI workflow by hand on the default branch (Actions, CI, Run workflow) and release when it is green',
        };
    const newest = full[0];
    if (newest.conclusion === 'success')
        return { green: true, reason: `the newest full run (${newest.event}) succeeded` };
    return {
        green: false,
        reason: `the newest full run (${newest.event}) is '${newest.conclusion || 'not finished'}', not success`,
    };
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:').href) {
    const { green, reason } = verdict(JSON.parse(readFileSync(process.argv[2], 'utf8')));
    console.log(green ? `CI is green: ${reason}` : `CI is not green: ${reason}`);
    process.exit(green ? 0 : 1);
}
