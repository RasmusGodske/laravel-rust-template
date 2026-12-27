#!/usr/bin/env node
/**
 * `npm run review:run -- --base origin/main`: reviews the current branch, one small reviewer per lens whose triggers match.
 *
 *   --base <ref>   the branch the change goes into (default origin/main)
 *   --head <ref>   the change (default HEAD)
 *   --plan-only    print the plan and stop: no model, no cost
 *
 * The reviewer is a command that reads a brief on stdin and prints one JSON answer on stdout. By default it is `claude -p`
 * (Claude Code) with read-only tools; set REVIEW_COMMAND to use another (the tests use a scripted one). Answers are kept by the hash of
 * what was asked, so the same commit gives the same findings on a second run.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fanIn, toMarkdown } from './fan-in.mjs';
import { beyondThatCounts, fileOfId, readState, stateOf, stateWithFinalBlockers } from './rounds.mjs';
import { makePlan, skippedIds, writePlan } from './plan.mjs';

// Claude Code in print mode. It logs in with CLAUDE_CODE_OAUTH_TOKEN in CI (a token from `claude setup-token`) or with
// your own `claude` login locally; no API key. The reviewer has Read, Grep and Glob inside the checkout and nothing else
// (--tools): no shell command, no edit, no MCP server, no CLAUDE.md.
const DEFAULT_COMMAND = [
    'CLAUDE_CODE_DISABLE_CLAUDE_MDS=1 claude -p --model sonnet --output-format text --strict-mcp-config',
    '--tools "Read,Grep,Glob"',
    '--allowedTools "Read(./**)" "Grep(./**)" "Glob(./**)"',
].join(' ');

export function parseAnswer(output) {
    const start = output.indexOf('{');
    const end = output.lastIndexOf('}');
    if (start < 0 || end < start) throw new Error('the reviewer did not answer with JSON');
    return JSON.parse(output.slice(start, end + 1));
}

export function review({
    root,
    base,
    head,
    out,
    command,
    previous = null,
    skips = {},
    final = false,
    roundState = null,
}) {
    const headSha = execFileSync('git', ['rev-parse', head], { cwd: root, encoding: 'utf8' }).trim();
    // The same commit again (a re-run of the job): the answer is the one already given, unless a skip is waiting to be judged.
    if (!final && previous && previous.head === headSha && skippedIds(previous, skips).length === 0)
        return { ...previous, followed: 0, dropped: [], beyond: [], reused: true, plan: null };

    let report = attempt({
        root,
        base,
        head,
        out,
        command,
        previous: final ? null : previous,
        skips,
        final,
        roundState,
    });
    // What goes with a fix (its pictures, tests, records, a helper of its module) is not beyond it.
    if (!final && report.plan.later) {
        const newFiles = execFileSync('git', ['diff', '--name-only', '--diff-filter=A', previous.head, report.head], {
            cwd: root,
            encoding: 'utf8',
        })
            .split('\n')
            .filter(Boolean);
        const claimedSources = report.plan.claims.map((id) => {
            try {
                return execFileSync('git', ['show', `${report.head}:${fileOfId(id)}`], { cwd: root, encoding: 'utf8' });
            } catch {
                return '';
            }
        });
        report.beyond = beyondThatCounts(report.beyond, { claims: report.plan.claims, newFiles, claimedSources });
    }
    if (!final && report.plan.later && report.beyond.length > 0) {
        // More than the fixes arrived: the whole change is reviewed again, and the round count starts over.
        report = attempt({ root, base, head, out, command, previous: null, skips, final });
        report.reset = 'the push contains code beyond the fixes it names';
    } else if (report.plan.reset) report.reset = report.plan.reset;
    if (final) {
        report.final = true;
        if (roundState) report.state = stateWithFinalBlockers(roundState, report);
    }
    writeFileSync(join(out, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
    writeFileSync(join(out, 'report.md'), toMarkdown(report));
    return report;
}

function attempt({ root, base, head, out, command, previous, skips, final, roundState = null }) {
    const plan = makePlan(root, base, head, { previous, skips });
    // The final pass is told what the rounds accepted a skip for: it may not turn one into a blocker unless it says what is new.
    const accepted = final ? (roundState?.findings ?? []).filter((finding) => finding.status === 'skipped') : [];
    const summary = writePlan(root, plan, out, { skips, final, accepted });
    const cache = join(out, 'cache');
    mkdirSync(cache, { recursive: true });
    const answers = {};
    const annotated = {};
    for (const { lens } of plan.applied) {
        const brief = readFileSync(join(out, lens.name, 'brief.md'), 'utf8');
        annotated[lens.name] = readFileSync(join(out, lens.name, 'diff.txt'), 'utf8');
        const key = createHash('sha256').update(command).update('\0').update(brief).digest('hex');
        const cached = join(cache, `${key}.json`);
        if (existsSync(cached) && !process.env.REVIEW_NO_CACHE) {
            answers[lens.name] = JSON.parse(readFileSync(cached, 'utf8'));
            continue;
        }
        const run = spawnSync('sh', ['-c', command], {
            cwd: root,
            input: brief,
            encoding: 'utf8',
            maxBuffer: 64 * 1024 * 1024,
        });
        if (run.status !== 0) throw new Error(`the reviewer for ${lens.name} failed: ${run.stderr || run.stdout}`);
        answers[lens.name] = parseAnswer(run.stdout);
        writeFileSync(cached, `${JSON.stringify(answers[lens.name], null, 2)}\n`);
    }
    const round = plan.later ? previous.round + 1 : 1;
    const report = fanIn(plan.applied, answers, {
        round,
        previous: plan.previous,
        skips,
        annotated,
        head: plan.head,
        final,
        accepted,
    });
    return {
        ...report,
        plan: { ...summary, later: plan.later, reset: plan.reset, claims: plan.claims, claimNotes: plan.claimNotes },
    };
}

const readJson = (file) => (file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null);

function main() {
    const args = process.argv.slice(2);
    const arg = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
    const root = resolve(process.cwd());
    const base = arg('--base', 'origin/main');
    const head = arg('--head', 'HEAD');
    const final = args.includes('--final');
    const out = resolve(root, final ? '.review/final' : '.review');
    // The last round's review, from a file (`--previous`: a review comment or a state file) or, on your own machine, from your last run.
    const previousFile = arg('--previous', join(root, '.review/state.json'));
    const previousText = existsSync(previousFile) ? readFileSync(previousFile, 'utf8') : '';
    const previous = final
        ? null
        : (readState(previousText) ?? (previousText.startsWith('{') ? readJson(previousFile) : null));
    // The final pass runs right after the round, which has written its state: the pass adds its blockers to it.
    const roundState = final ? readJson(join(root, '.review/state.json')) : null;
    const skips = readJson(arg('--skips', null)) ?? {};
    if (args.includes('--plan-only')) {
        console.log(JSON.stringify(writePlan(root, makePlan(root, base, head, { previous, skips }), out), null, 2));
        return;
    }
    const report = review({
        root,
        base,
        head,
        out,
        command: process.env.REVIEW_COMMAND ?? DEFAULT_COMMAND,
        previous,
        skips,
        final,
        roundState,
    });
    if (!final) writeFileSync(join(root, '.review/state.json'), `${JSON.stringify(stateOf(report))}\n`);
    process.stdout.write(toMarkdown(report));
    process.exit(report.verdict === 'pass' ? 0 : 1);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
