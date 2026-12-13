import { problem } from '../lib/files.mjs';
import { bare, rustFacts } from '../lib/rust-facts.mjs';

export const meta = {
    rule: 'R20',
    name: 'navigation-file',
    summary:
        'every navigation entry (sidebar or tab) is declared in the `config/web_shell_<shell>_navigation.rs` of its shell, `src/modules/web_shell/modules/<shell>/config/`, and nowhere else, and every page has breadcrumbs in its typed props',
    fix: 'add the entry to the navigation file of its shell (`src/modules/web_shell/modules/<shell>/config/web_shell_<shell>_navigation.rs`); give the page struct a `breadcrumbs: Vec<Breadcrumb>` field',
};

export function run(root) {
    const problems = [];
    const facts = rustFacts(root, ['src']);
    for (const [file, found] of facts) {
        if (found.error) continue;
        if (
            /^src\/modules\/web_shell\/modules\/\w+\/config\/web_shell_\w+_navigation\.rs$/.test(file) ||
            file === 'src/modules/web_shell/data/web_shell_nav_entry.rs'
        )
            continue;
        // Built as `WebShellNavEntry::new(..)` or `WebShellNavEntry { .. }`; mentioning the type is fine.
        const built = [
            ...found.calls.filter((call) => call.kind === 'path' && bare(call.path) === 'WebShellNavEntry::new'),
            ...found.literals.filter((literal) => bare(literal.path) === 'WebShellNavEntry'),
        ];
        for (const entry of built)
            problems.push(
                problem(
                    file,
                    entry.line,
                    'a navigation entry declared outside the navigation file of its shell (src/modules/web_shell/modules/<shell>/config/)',
                ),
            );
    }
    // Every page struct carries breadcrumbs, so the frame can show them and they cannot drift from the routes.
    for (const [file, found] of facts) {
        if (!file.startsWith('src/modules/') || found.error) continue;
        for (const type of found.types) {
            if (
                type.kind !== 'struct' ||
                !type.public ||
                !type.derives.some((derive) => derive.split('::').at(-1) === 'Page')
            )
                continue;
            if (type.name === 'WebShellErrorViewData') continue;
            if (
                !type.fields.some(
                    (field) => field.name === 'breadcrumbs' && /^Vec<Breadcrumb>$/.test(field.ty.replace(/\s+/g, '')),
                )
            )
                problems.push(
                    problem(file, type.line, `the page \`${type.name}\` has no \`breadcrumbs: Vec<Breadcrumb>\``),
                );
        }
    }
    return problems;
}
