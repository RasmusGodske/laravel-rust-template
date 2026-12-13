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
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fanIn, toMarkdown } from './fan-in.mjs';
import { makePlan, writePlan } from './plan.mjs';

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

export function review({ root, base, head, out, command }) {
    const plan = makePlan(root, base, head);
    const summary = writePlan(root, plan, out);
    const cache = join(out, 'cache');
    mkdirSync(cache, { recursive: true });
    const answers = {};
    for (const { lens } of plan.applied) {
        const brief = readFileSync(join(out, lens.name, 'brief.md'), 'utf8');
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
    const report = { ...fanIn(plan.applied, answers), plan: summary };
    writeFileSync(join(out, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
    writeFileSync(join(out, 'report.md'), toMarkdown(report));
    return report;
}

function main() {
    const args = process.argv.slice(2);
    const arg = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
    const root = resolve(process.cwd());
    const base = arg('--base', 'origin/main');
    const head = arg('--head', 'HEAD');
    const out = resolve(root, '.review');
    if (args.includes('--plan-only')) {
        console.log(JSON.stringify(writePlan(root, makePlan(root, base, head), out), null, 2));
        return;
    }
    const report = review({ root, base, head, out, command: process.env.REVIEW_COMMAND ?? DEFAULT_COMMAND });
    process.stdout.write(toMarkdown(report));
    process.exit(report.verdict === 'pass' ? 0 : 1);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
