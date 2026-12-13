import { problem } from '../lib/files.mjs';
import { bare, rustFacts } from '../lib/rust-facts.mjs';

export const meta = {
    rule: 'R11',
    name: 'no-account-delete',
    summary: 'no delete of a user or service account row exists: disabling and erasing are the only ways out',
    fix: 'disable the account (it can be undone) or erase the user (name and email replaced); never delete the row',
};

const ACCOUNTS = new Set(['User', 'ServiceAccount']);
const TABLES = /^(?:users|service_accounts)$/;

export function run(root) {
    const problems = [];
    for (const [file, facts] of rustFacts(root, ['src', 'database'])) {
        if (facts.error) continue;
        const inAccountModule = /^src\/modules\/(user|service_account)\//.test(file);
        const deletes = (line) => problems.push(problem(file, line, 'deletes a user or service account row'));
        for (const call of facts.calls) {
            if (
                call.kind === 'path' &&
                call.name === 'destroy' &&
                ACCOUNTS.has(bare(call.path).split('::').at(-2) ?? '')
            )
                deletes(call.line);
            // `User::query()....delete()` and `db::table("users")....delete()`
            if (call.kind === 'method' && call.name === 'delete') {
                const onAccount =
                    ACCOUNTS.has(bare(call.chain[0] ?? '').split('::')[0]) &&
                    /::query$/.test(bare(call.chain[0] ?? ''));
                if (
                    onAccount ||
                    (call.chain[0]?.endsWith('db::table') &&
                        facts.calls.some(
                            (other) =>
                                other.line === call.line &&
                                other.kind === 'path' &&
                                TABLES.test(other.strings[0] ?? ''),
                        ))
                )
                    deletes(call.line);
                else if (inAccountModule && call.chain.length === 1 && !call.chain[0].includes('::'))
                    problems.push(problem(file, call.line, 'deletes a row in the user or service account module'));
            }
            if (
                call.kind === 'method' &&
                call.name === 'destroy' &&
                inAccountModule &&
                call.chain.length === 1 &&
                !call.chain[0].includes('::')
            )
                problems.push(problem(file, call.line, 'deletes a row in the user or service account module'));
        }
        for (const text of facts.strings) {
            if (/delete\s+from\s+["'`]?(?:users|service_accounts)\b/i.test(text.value)) deletes(text.line);
        }
    }
    return problems;
}
