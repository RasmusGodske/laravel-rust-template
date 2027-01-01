import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { problem } from '../lib/files.mjs';

export const meta = {
    rule: 'R24',
    name: 'dependency-exceptions',
    summary:
        'every ignored vulnerability finding states a reason and an end date, and once the date has passed the build fails again',
    fix: 'say why the finding is accepted and until when (`effectiveUntil` in osv-scanner.toml; `until YYYY-MM-DD` in the reason of a deny.toml entry), or take the fixed version',
};

/** Today, as a date: tests set `CHECK_TODAY`. */
function today() {
    return new Date(process.env.CHECK_TODAY ?? Date.now()).toISOString().slice(0, 10);
}

/** The `[[IgnoredVulns]]` entries of an osv-scanner.toml: id, reason, the end date, with the line each starts on. The scanner calls the date `effectiveUntil` (`ignoreUntil` is its old name, still read). */
export function osvIgnores(text) {
    const entries = [];
    let current = null;
    text.split('\n').forEach((line, index) => {
        if (/^\[\[IgnoredVulns\]\]/.test(line)) entries.push((current = { line: index + 1 }));
        else if (/^\[/.test(line)) current = null;
        else if (current) {
            const pair = line.match(/^(\w+)\s*=\s*"?([^"\n]*)"?\s*$/);
            if (pair) current[pair[1]] = pair[2];
        }
    });
    return entries;
}

/** The entries of `ignore = [...]` in a deny.toml: id and reason. */
export function denyIgnores(text) {
    const entries = [];
    const block = text.match(/^ignore\s*=\s*\[([\s\S]*?)^\]/m);
    if (!block) return entries;
    const start = text.slice(0, block.index).split('\n').length;
    for (const item of block[1].matchAll(/\{[^}]*\}|"[^"]*"/g)) {
        const text = item[0];
        entries.push({
            line: start + block[1].slice(0, item.index).split('\n').length - 1,
            id: text.match(/id\s*=\s*"([^"]+)"/)?.[1] ?? text.replaceAll('"', ''),
            reason: text.match(/reason\s*=\s*"([^"]*)"/)?.[1],
        });
    }
    return entries;
}

export function run(root) {
    const problems = [];
    const now = today();
    const check = (file, line, id, reason, until) => {
        if (!reason?.trim()) problems.push(problem(file, line, `${id} is ignored without a reason`));
        if (!/^\d{4}-\d{2}-\d{2}$/.test(until ?? ''))
            problems.push(problem(file, line, `${id} is ignored without an end date`));
        else if (until < now)
            problems.push(
                problem(
                    file,
                    line,
                    `the exception for ${id} ended on ${until}: take the fix or renew it with a new reason`,
                ),
            );
    };
    const osv = join(root, 'osv-scanner.toml');
    if (existsSync(osv))
        for (const entry of osvIgnores(readFileSync(osv, 'utf8')))
            check(
                'osv-scanner.toml',
                entry.line,
                entry.id ?? '(no id)',
                entry.reason,
                entry.effectiveUntil ?? entry.ignoreUntil,
            );
    const deny = join(root, 'deny.toml');
    if (existsSync(deny))
        for (const entry of denyIgnores(readFileSync(deny, 'utf8')))
            check(
                'deny.toml',
                entry.line,
                entry.id,
                entry.reason,
                entry.reason?.match(/until (\d{4}-\d{2}-\d{2})/)?.[1],
            );
    return problems;
}
