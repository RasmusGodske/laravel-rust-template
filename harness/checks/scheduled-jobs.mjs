import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { filesWith, problem, read } from '../lib/files.mjs';
import { pipelineIsPullRequestOnly } from '../lib/pipeline.mjs';

export const meta = {
    rule: 'R32',
    name: 'scheduled-jobs',
    summary:
        'every scheduled job (src/schedule.rs, a workflow with a schedule) is in scheduled-jobs.json as watched or not worth watching with a reason, a job in Rust names the command that runs it by hand, and nothing there runs nowhere',
    fix: 'add the job to scheduled-jobs.json with `watched` and a `why` (for a watched job, the monitor alerts when its check-in is missing) and, for a job in Rust, the `command` that runs it by hand (`#[command("module:name")]`); or remove the entry of a job that no longer exists',
};

const FILE = 'scheduled-jobs.json';

/** The job types `src/schedule.rs` registers: `schedule.scheduled_job(RetentionJob::scheduled())`. */
export function registeredJobs(root) {
    if (!existsSync(join(root, 'src/schedule.rs'))) return [];
    return [...read(root, 'src/schedule.rs').matchAll(/scheduled_job\(\s*(\w+)::/g)].map((match) => match[1]);
}

/** The commands the application defines: `#[command("auth:retention")]`. */
export function commandNames(root) {
    const names = [];
    for (const file of filesWith(root, 'src', ['.rs']))
        for (const match of read(root, file).matchAll(/#\[command\("([^"]+)"\)\]/g)) names.push(match[1]);
    return names;
}

/** The workflows that run on a timer. */
export function scheduledWorkflows(root) {
    const found = [];
    for (const file of filesWith(root, '.github/workflows', ['.yml', '.yaml'])) {
        let workflow;
        try {
            workflow = parse(read(root, file));
        } catch {
            continue;
        }
        const on = workflow?.on ?? workflow?.true;
        if (on && typeof on === 'object' && on.schedule) found.push(file.split('/').pop());
    }
    return found;
}

export function run(root) {
    const path = join(root, FILE);
    if (!existsSync(path)) return [problem(FILE, 1, 'is missing: list every scheduled job and decide each one')];
    let jobs;
    try {
        jobs = JSON.parse(readFileSync(path, 'utf8')).jobs ?? {};
    } catch {
        return [problem(FILE, 1, 'is not valid JSON')];
    }
    const problems = [];
    const entries = Object.entries(jobs);
    const commands = new Set(commandNames(root));
    for (const [key, job] of entries) {
        if (job.kind === 'rust') {
            if (!String(job.command ?? '').trim())
                problems.push(
                    problem(
                        FILE,
                        1,
                        `${key}: name the \`command\` that runs ${job.source} by hand (a job nobody can run cannot be shown working)`,
                    ),
                );
            else if (!commands.has(job.command))
                problems.push(
                    problem(
                        FILE,
                        1,
                        `${key}: the command \`${job.command}\` does not exist (\`#[command("${job.command}")]\`)`,
                    ),
                );
        }
        if (typeof job.watched !== 'boolean') problems.push(problem(FILE, 1, `${key}: say \`watched\` true or false`));
        if (!String(job.why ?? '').trim())
            problems.push(problem(FILE, 1, `${key}: say why it is watched, or why it is not worth watching`));
    }
    const sources = (kind) => new Set(entries.filter(([, job]) => job.kind === kind).map(([, job]) => job.source));
    const rust = sources('rust');
    const workflows = sources('workflow');
    for (const job of registeredJobs(root))
        if (!rust.has(job)) problems.push(problem('src/schedule.rs', 1, `${job} is scheduled but not in ${FILE}`));
    for (const file of scheduledWorkflows(root))
        if (!workflows.has(file))
            problems.push(problem(`.github/workflows/${file}`, 1, `runs on a schedule but is not in ${FILE}`));
    const registered = new Set(registeredJobs(root));
    const scheduledFiles = new Set(scheduledWorkflows(root));
    for (const [key, job] of entries) {
        if (job.kind === 'rust' && !registered.has(job.source))
            problems.push(problem(FILE, 1, `${key}: ${job.source} is not scheduled in src/schedule.rs any more`));
        // A pipeline that runs on pull requests only has no schedule: a workflow entry stays a decision, and does not need one.
        if (job.kind === 'workflow' && !scheduledFiles.has(job.source) && !pipelineIsPullRequestOnly(root))
            problems.push(problem(FILE, 1, `${key}: ${job.source} has no schedule any more`));
    }
    return problems;
}
