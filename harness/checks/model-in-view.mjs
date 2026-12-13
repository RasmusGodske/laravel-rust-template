import { problem } from '../lib/files.mjs';
import { bare, rustFacts } from '../lib/rust-facts.mjs';

export const meta = {
    rule: 'R3',
    name: 'model-in-view',
    summary:
        'only view structs reach the frontend: a model never appears in a page, shared props, exported struct or JSON response',
    fix: 'build a view struct named for the view (CarIndexViewData) from the model inside the module, and send that',
};

const VIEW_DERIVES = new Set(['Page', 'SharedProps', 'TS', 'Serialize']);
const SENDERS = new Set(['Json', 'render']);

export function run(root) {
    const problems = [];
    const all = rustFacts(root, ['src']);
    const models = new Set();
    for (const facts of all.values())
        for (const type of facts.types ?? [])
            if (type.kind === 'struct' && type.attrs.some((attr) => attr.name === 'model')) models.add(type.name);
    if (models.size === 0) return problems;
    const mentions = (text) => [...models].find((name) => new RegExp(`\\b${name}\\b`).test(text));
    for (const [file, facts] of all) {
        if (facts.error) continue;
        // A struct that derives something the frontend reads may not hold a model.
        for (const type of facts.types) {
            if (type.kind !== 'struct' || !type.public || type.attrs.some((attr) => attr.name === 'model')) continue;
            if (!type.derives.some((derive) => VIEW_DERIVES.has(derive.split('::').at(-1)))) continue;
            const found = type.fields.map((field) => mentions(field.ty)).find(Boolean);
            if (found)
                problems.push(
                    problem(
                        file,
                        type.line,
                        `\`${type.name}\` holds the model \`${found}\` and reaches the frontend: send a view struct instead`,
                    ),
                );
        }
        // A model handed to JSON or to a page.
        for (const path of facts.paths) {
            const found = SENDERS.has(bare(path.path)) ? mentions(path.path) : undefined;
            if (found)
                problems.push(
                    problem(file, path.line, `the model \`${found}\` is sent out directly: send a view struct instead`),
                );
        }
        for (const call of facts.calls) {
            const sends =
                (call.kind === 'macro' && call.name === 'props') || (call.kind !== 'macro' && SENDERS.has(call.name));
            const found = sends ? call.args.map(mentions).find(Boolean) : undefined;
            if (found)
                problems.push(
                    problem(file, call.line, `the model \`${found}\` is sent out directly: send a view struct instead`),
                );
        }
        // A model may not be re-exported from a module's surface.
        if (file.endsWith('mod.rs')) {
            for (const use of facts.uses) {
                if (use.public && mentions(use.path.split('::').at(-1) ?? ''))
                    problems.push(
                        problem(
                            file,
                            use.line,
                            `the module's surface re-exports a model: keep models private to their module`,
                        ),
                    );
            }
        }
    }
    return problems;
}
