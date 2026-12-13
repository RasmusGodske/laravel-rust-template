import { problem } from '../lib/files.mjs';
import { rustFacts } from '../lib/rust-facts.mjs';

export const meta = {
    rule: 'R14',
    name: 'no-sql-from-strings',
    summary: 'SQL goes through the query builder only: none is assembled from strings with `format!` or concatenation',
    fix: 'use the query builder (`Model::query().filter(..)`) or a bound parameter in `db::query!`, never a string you built',
};

const SQL =
    /\b(?:select\s[\s\S]{0,200}\sfrom|insert\s+into|update\s+\w+\s+set|delete\s+from|drop\s+table|alter\s+table|where\s+\w+\s*=)\b/i;
const BUILDING_MACROS = new Set(['format', 'write', 'writeln']);

export function run(root) {
    const problems = [];
    for (const [file, facts] of rustFacts(root, ['src'])) {
        if (facts.error) continue;
        for (const call of facts.calls) {
            const building =
                (call.kind === 'macro' && BUILDING_MACROS.has(call.name)) ||
                (call.kind === 'method' && call.name === 'push_str');
            if (building && call.strings.some((text) => SQL.test(text)))
                problems.push(problem(file, call.line, 'SQL assembled from a string: use the query builder'));
        }
        for (const concat of facts.concats) {
            if (SQL.test(concat.left))
                problems.push(problem(file, concat.line, 'SQL concatenated from strings: use the query builder'));
        }
    }
    return problems;
}
