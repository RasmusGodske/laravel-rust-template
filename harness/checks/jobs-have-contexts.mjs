import { problem } from '../lib/files.mjs';
import { bare, rustFacts } from '../lib/rust-facts.mjs';

export const meta = {
    rule: 'R17',
    name: 'jobs-have-contexts',
    summary:
        'every job carries a job context, jobs are queued and scheduled only through the context-taking functions, every timer is listed in the schedule file, and no system actor is invented for work nobody triggered',
    fix: 'implement `ContextJob` for the job (it holds a `JobContext`), queue it with `jobs::dispatch`, and register it in `src/schedule.rs` with `schedule.scheduled_job(..)`',
};

/** Nobody is invented to stand in for nobody: a job nobody triggered has no actor, and says so. */
const INVENTED = new Set(['Actor::system', 'Principal::System', 'Performer::Job']);
const SCHEDULE_FILE = 'src/schedule.rs';
const JOBS_MODULE = /^src\/modules\/support\/modules\/runtime\/modules\/jobs\//;
const SCHEDULING = new Set(['job', 'call', 'command', 'scheduled_job']);

export function run(root) {
    const problems = [];
    for (const [file, facts] of rustFacts(root, ['src'])) {
        if (facts.error) continue;
        const allowedRaw = file === SCHEDULE_FILE || JOBS_MODULE.test(file);
        if (!allowedRaw) {
            const outside = (line, what) =>
                problems.push(
                    problem(
                        file,
                        line,
                        `\`${what}\` outside the jobs module (support/runtime/jobs) and the schedule file: queue with jobs::dispatch, schedule in ${SCHEDULE_FILE}`,
                    ),
                );
            for (const call of facts.calls) {
                if (call.kind === 'method' && call.name === 'dispatch') outside(call.line, '.dispatch()');
                else if (call.kind === 'method' && SCHEDULING.has(call.name) && call.chain[0] === 'schedule')
                    outside(call.line, `schedule.${call.name}(`);
                else if (call.kind === 'path' && /(?:^|::)queue::dispatch(?:_sync)?$/.test(bare(call.path)))
                    outside(call.line, `${bare(call.path)}(`);
            }
            for (const attr of facts.attrs)
                if (attr.name === 'schedule::tasks') outside(attr.line, '#[schedule::tasks]');
        }
        for (const path of facts.paths) {
            const name = bare(path.path).split('::').slice(-2).join('::');
            if (INVENTED.has(name))
                problems.push(
                    problem(
                        file,
                        path.line,
                        `\`${name}\` is an invented system actor: a job nobody triggered has no actor (JobContext::scheduled())`,
                    ),
                );
        }
        for (const type of facts.types) {
            if (type.kind === 'enum' && type.name === 'Principal' && type.variants.includes('System'))
                problems.push(
                    problem(
                        file,
                        type.line,
                        '`enum Principal { System }` is an invented system actor: a job nobody triggered has no actor (JobContext::scheduled())',
                    ),
                );
        }
        // Every `#[job] impl X` has `impl ContextJob for X` in the same file.
        for (const attr of facts.attrs) {
            const impl = /^impl (\w+)/.exec(attr.target);
            if (attr.name !== 'job' || !impl) continue;
            const has = facts.impls.some(
                (found) =>
                    found.trait_name &&
                    bare(found.trait_name).split('::').at(-1) === 'ContextJob' &&
                    bare(found.self_ty) === impl[1],
            );
            if (!has)
                problems.push(
                    problem(
                        file,
                        attr.line,
                        `job \`${impl[1]}\` does not implement ContextJob: a job carries a context, which says who started it, when someone did`,
                    ),
                );
        }
    }
    return problems;
}
