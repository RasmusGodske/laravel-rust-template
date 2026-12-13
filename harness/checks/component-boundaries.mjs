import { filesWith, lineOf, problem, read } from '../lib/files.mjs';

export const meta = {
    rule: 'R4',
    name: 'component-boundaries',
    summary:
        'pure components import no connected code, router, requests or stores; stock components know no domain; imports stop at a component folder',
    fix: 'move the request, router or store use into the connected twin and pass the data in as props; import a component by its folder, never a file inside it',
};

const SOURCE = ['.ts', '.vue', '.js', '.mjs'];
const IMPORT = /(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)['"]([^'"]+)['"]/g;
/** What a pure file may never import: it makes requests, reads the router or holds state. */
const IMPURE = [
    [/^@inertiajs\//, 'Inertia'],
    [/^axios$/, 'axios'],
    [/^vue-router$/, 'the router'],
    [/^pinia$/, 'a store'],
    [/^@\/actions(\/|$)/, 'route helpers'],
    [/^@\/wayfinder(\/|$)/, 'route helpers'],
    [/generated\/actions/, 'route helpers'],
    [/connected-components/, 'connected code'],
];
/** A pure file may import its own layer, the stock components and the module's generated types, never app code. */
const PUBLIC_BESIDES_INDEX = /\.(fixtures|harness)$/;

export function run(root) {
    const problems = [];
    const pure = filesWith(root, 'resources/js/stock-components', SOURCE).concat(
        filesWith(root, 'resources/js/domain-components', SOURCE),
    );
    for (const file of pure) {
        if (file.includes('/generated/') || /\.(test|spec)\.ts$/.test(file) || file.includes('/stock-components/lint/'))
            continue;
        const text = read(root, file);
        for (const match of text.matchAll(IMPORT)) {
            const specifier = match[1];
            const line = lineOf(text, match.index);
            for (const [pattern, what] of IMPURE) {
                if (pattern.test(specifier))
                    problems.push(
                        problem(
                            file,
                            line,
                            `a pure file imports ${what} (${specifier}): requests and navigation belong to the connected twin`,
                        ),
                    );
            }
            if (file.startsWith('resources/js/stock-components/') && /domain-components/.test(specifier))
                problems.push(
                    problem(file, line, `a stock component imports ${specifier}: stock components know no domain type`),
                );
            if (
                file.startsWith('resources/js/domain-components/') &&
                specifier.startsWith('@/') &&
                !/^@\/(stock-components|domain-components)(\/|$)/.test(specifier)
            ) {
                problems.push(
                    problem(
                        file,
                        line,
                        `a domain component imports ${specifier}: it imports stock components, its own module and npm packages only`,
                    ),
                );
            }
        }
    }
    // An import goes to a component's folder, never to a file inside it.
    for (const file of filesWith(root, 'resources/js', SOURCE)) {
        if (file.includes('/generated/') || file.includes('/stock-components/lint/')) continue;
        const text = read(root, file);
        for (const match of text.matchAll(IMPORT)) {
            const specifier = match[1];
            const stock = /^@\/stock-components\/(primitives|patterns|shells)\/([^/]+)\/(.+)$/.exec(specifier);
            const domain = /^@\/domain-components\/modules\/([^/]+)\/(pages|components)\/([^/]+)\/(.+)$/.exec(
                specifier,
            );
            const inside = (prefix) => file.startsWith(prefix);
            if (
                stock &&
                !PUBLIC_BESIDES_INDEX.test(stock[3]) &&
                !inside(`resources/js/stock-components/${stock[1]}/${stock[2]}/`)
            ) {
                problems.push(
                    problem(
                        file,
                        lineOf(text, match.index),
                        `imports ${specifier}, past the index of ${stock[1]}/${stock[2]}: import the folder`,
                    ),
                );
            }
            if (
                domain &&
                !PUBLIC_BESIDES_INDEX.test(domain[4]) &&
                !inside(`resources/js/domain-components/modules/${domain[1]}/${domain[2]}/${domain[3]}/`)
            ) {
                problems.push(
                    problem(
                        file,
                        lineOf(text, match.index),
                        `imports ${specifier}, past the index of ${domain[3]}: import the folder`,
                    ),
                );
            }
        }
    }
    return problems;
}
