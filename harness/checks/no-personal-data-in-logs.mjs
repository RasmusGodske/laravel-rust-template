import { problem } from '../lib/files.mjs';
import { rustFacts } from '../lib/rust-facts.mjs';

export const meta = {
    rule: 'R11',
    name: 'no-personal-data-in-logs',
    summary:
        'no log, audit or history table has a name, email or phone column, and no log line carries a token, password, email or name field',
    fix: 'point at an actor by id instead of copying personal data; log ids, never values',
};

const LOG_TABLE = /(?:log|logs|audit|audits|history|activity|activities|events)$/;
const PERSONAL = /^(?:name|first_name|last_name|full_name|email|phone|phone_number|mobile|address)$/;
const SECRET_FIELD =
    /^(?:token|password|secret|email|phone|name|authorization|cookie|api_key|secret_key|private_key|credential|credentials|otp|code)$/i;
const LOG_MACROS = new Set(['trace', 'debug', 'info', 'warn', 'error', 'log_event']);

export function run(root) {
    const problems = [];
    for (const [file, facts] of rustFacts(root, ['database/migrations'])) {
        if (facts.error) continue;
        // A table's columns are the `table.<kind>("column")` calls between its `create("table", ..)` and the next one.
        const creates = facts.calls.filter(
            (call) => call.kind === 'method' && call.name === 'create' && call.strings.length > 0,
        );
        creates.forEach((create, index) => {
            const table = create.strings[0];
            if (!LOG_TABLE.test(table)) return;
            const end = creates[index + 1]?.line ?? Infinity;
            for (const column of facts.calls) {
                if (
                    column.kind !== 'method' ||
                    column.chain[0] !== 'table' ||
                    column.line < create.line ||
                    column.line >= end
                )
                    continue;
                const name = column.strings[0];
                if (name && PERSONAL.test(name))
                    problems.push(
                        problem(file, column.line, `\`${table}\` has a personal column \`${name}\`: log an id`),
                    );
            }
        });
    }
    for (const [file, facts] of rustFacts(root, ['src'])) {
        if (facts.error) continue;
        for (const call of facts.calls) {
            if (
                call.kind === 'macro' &&
                LOG_MACROS.has(call.name) &&
                (call.name === 'log_event' ? call.args : call.leading).some((word) => SECRET_FIELD.test(word))
            )
                problems.push(
                    problem(file, call.line, 'a log line carries a field named like a token, password, email or name'),
                );
        }
    }
    return problems;
}
