import { problem } from '../lib/files.mjs';
import { bare, rustFacts } from '../lib/rust-facts.mjs';

export const meta = {
    rule: 'R19',
    name: 'seed-through-services',
    summary: 'the seed writes through the modules` services only, never to tables directly',
    fix: 'call the module`s on-behalf service (or registration) as an admin actor, so the seed obeys the rules the app does',
};

const WRITE_METHODS = new Set(['insert', 'upsert', 'delete', 'destroy']);

export function run(root) {
    const problems = [];
    for (const [file, facts] of rustFacts(root, ['database/seeders'])) {
        if (facts.error) continue;
        const direct = (line, what) =>
            problems.push(problem(file, line, `the seed writes directly (${what}): go through a module service`));
        for (const call of facts.calls) {
            if (call.kind === 'macro' && ['create', 'update', 'row'].includes(call.name))
                direct(call.line, `${call.name}!(`);
            else if (call.kind === 'method' && WRITE_METHODS.has(call.name)) direct(call.line, `.${call.name}(`);
            else if (call.kind === 'path' && call.name === 'factory') direct(call.line, '::factory(');
        }
        for (const path of facts.paths) {
            if (/^(?:laravel::)?db::(?:table|query|raw)$/.test(bare(path.path))) direct(path.line, bare(path.path));
        }
        for (const use of facts.uses) {
            if (
                /^crate::modules::[\w:]+::(?:models|data_views)(?:::|$)/.test(use.path) ||
                /^crate::modules::[\w:]+::services::(?!on_behalf(?:::|$))\w+/.test(use.path)
            )
                direct(use.line, `use ${use.path}`);
        }
    }
    return problems;
}
