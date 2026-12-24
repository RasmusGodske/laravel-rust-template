import { existsSync } from 'node:fs';
import { filesWith, lineOf, problem, read, stripRustComments } from '../lib/files.mjs';
import { LIST, MACRO_MODULE, collect, render } from '../log-events/generate.mjs';

export const meta = {
    rule: 'R38',
    name: 'log-events',
    summary:
        'a log line is written only with `log_event!`, named `<module>.<what_happened>` by a string literal that starts with the module the line is written in, unique, with its details as fields (no `{}` in the message); and `docs/log-events.md` is the list generated from them',
    fix: 'write the line as `log_event!(warn, "<module>.<what_happened>", detail = value, "a short message")` in place of `tracing::warn!`, give it a name no other line has, and run `npm run log-events:generate`',
};

const DIRECT =
    /\btracing::(?:trace|debug|info|warn|error|event|span)!|\buse\s+tracing::[^;]*\b(?:trace|debug|info|warn|error)\b/;
const LEVELS = new Set(['error', 'warn', 'info', 'debug']);

export function run(root) {
    const problems = [];
    for (const file of filesWith(root, 'src', ['.rs'])) {
        if (file.startsWith(MACRO_MODULE)) continue;
        const text = stripRustComments(read(root, file));
        const direct = DIRECT.exec(text);
        if (direct)
            problems.push(
                problem(
                    file,
                    lineOf(text, direct.index),
                    'a log line written with `tracing` directly: use `log_event!`',
                ),
            );
    }
    const events = collect(root);
    const seen = new Map();
    for (const event of events) {
        if (!LEVELS.has(event.level))
            problems.push(
                problem(
                    event.file,
                    event.line,
                    `\`${event.level}\` is not a level of a log line (error, warn, info, debug)`,
                ),
            );
        if (!/^[a-z0-9_]+\.[a-z0-9_]+$/.test(event.name))
            problems.push(
                problem(
                    event.file,
                    event.line,
                    `the log event \`${event.name}\` is not \`<module>.<what_happened>\`, lowercase with underscores`,
                ),
            );
        else if (event.name.split('.')[0] !== event.module)
            problems.push(
                problem(
                    event.file,
                    event.line,
                    `the log event \`${event.name}\` should start with \`${event.module}.\`: a line belongs to the module it is written in`,
                ),
            );
        if (seen.has(event.name))
            problems.push(
                problem(
                    event.file,
                    event.line,
                    `the log event \`${event.name}\` is used twice (also in ${seen.get(event.name)}): a kind of line has one name`,
                ),
            );
        else seen.set(event.name, `${event.file}:${event.line}`);
        // Details are fields: a message that interpolates is a sentence with the details glued in.
        const message = /"([^"]*)"\s*\)$/.exec(event.call);
        if (message && /\{[^}]*\}/.test(message[1]))
            problems.push(
                problem(
                    event.file,
                    event.line,
                    `the log event \`${event.name}\` has details in its message: put them in fields`,
                ),
            );
    }
    const expected = render(events);
    if (!existsSync(`${root}/${LIST}`) || read(root, LIST) !== expected)
        problems.push(problem(LIST, 0, 'the list of log events is out of date: run `npm run log-events:generate`'));
    return problems;
}
