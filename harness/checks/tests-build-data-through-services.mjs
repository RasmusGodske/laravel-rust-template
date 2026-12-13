import { problem } from '../lib/files.mjs';
import { bare, rustFacts } from '../lib/rust-facts.mjs';

export const meta = {
    rule: 'R20',
    name: 'tests-build-data-through-services',
    summary:
        "a test builds a module's data through that module`s creation services or a fixture it offers, never through its models, factories or its tables",
    fix: 'call the module`s on-behalf service (or its `testing` fixture, such as `user_with_password`); if it offers neither, add one to its public surface',
};

/** The compile-fail cases reach in on purpose, to prove the compiler refuses. */
const SKIPPED = /^tests\/modules\/support\/modules\/testing\/compile_fail\//;

export function run(root) {
    const problems = [];
    for (const [file, facts] of rustFacts(root, ['tests'])) {
        if (facts.error || SKIPPED.test(file)) continue;
        const direct = (line, what) =>
            problems.push(
                problem(
                    file,
                    line,
                    `the test builds data directly (${what}): go through the module's service or fixture`,
                ),
            );
        for (const call of facts.calls) {
            if (call.kind === 'macro' && ['create', 'update', 'row'].includes(call.name))
                direct(call.line, `${call.name}!(`);
            else if (call.kind === 'method' && ['upsert', 'destroy'].includes(call.name))
                direct(call.line, `.${call.name}(`);
            else if (call.kind === 'path' && call.name === 'factory') direct(call.line, '::factory(');
        }
        // Reading a table to assert on it is fine. Writing is not: a file that touches a table and calls a
        // write method, or runs raw SQL, builds rows the services never saw.
        const tables = facts.paths.some((path) => /^(?:laravel::)?db::table$/.test(bare(path.path)));
        for (const path of facts.paths) {
            if (/^(?:laravel::)?db::(?:query|raw)$/.test(bare(path.path))) direct(path.line, bare(path.path));
        }
        if (tables)
            for (const call of facts.calls)
                if (call.kind === 'method' && ['insert', 'update', 'delete'].includes(call.name))
                    direct(call.line, `.${call.name}( on a table`);
        for (const use of facts.uses) {
            if (/^(?:app|crate)::modules::[\w:]+::(?:models|factories|queries)(?:::|$)/.test(use.path))
                direct(use.line, `use ${use.path}`);
        }
    }
    return problems;
}
