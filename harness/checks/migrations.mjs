import { problem } from '../lib/files.mjs';
import { rustFacts } from '../lib/rust-facts.mjs';

export const meta = {
    rule: 'R9',
    name: 'migrations',
    summary: 'migrations retire, never drop: no new migration drops a column or a table',
    fix: 'rename the column or table with a `retired_` prefix and keep it; copy old values to a backup table before a migration rewrites or deletes rows',
};

const DROP_METHODS = new Set([
    'drop_column',
    'drop_columns',
    'drop_table',
    'drop_if_exists',
    'drop',
    'drop_constrained_foreign_id',
]);
const DROP_SQL = /\bdrop\s+(?:table|column)\b/i;

export function run(root) {
    const problems = [];
    for (const [file, facts] of rustFacts(root, ['database/migrations'])) {
        if (facts.error) continue;
        const drops = (line, what) =>
            problems.push(
                problem(
                    file,
                    line,
                    `drops a column or table (${what}): retire it by renaming with a \`retired_\` prefix`,
                ),
            );
        for (const call of facts.calls)
            if (call.kind === 'method' && DROP_METHODS.has(call.name)) drops(call.line, `.${call.name}(`);
        for (const text of facts.strings) if (DROP_SQL.test(text.value)) drops(text.line, DROP_SQL.exec(text.value)[0]);
    }
    return problems;
}
