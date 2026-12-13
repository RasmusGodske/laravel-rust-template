import { filesWith, lineOf, problem, read } from '../lib/files.mjs';
import { rustFacts } from '../lib/rust-facts.mjs';

export const meta = {
    rule: 'R23',
    name: 'no-handwritten-backend-types',
    summary:
        'no hand-written TypeScript type, interface or enum has the name of a Rust struct or enum sent to the frontend',
    fix: 'delete the hand-written copy and import the generated type from the generated/ folder of its module (`npm run types:generate`)',
};

/** The Rust structs and enums that derive what the frontend receives (`TS`, `Page`, `SharedProps`). */
export function backendTypeNames(root) {
    const names = new Set();
    for (const facts of rustFacts(root, ['src']).values())
        for (const type of facts.types ?? [])
            if (
                type.public &&
                type.derives.some((derive) => ['Page', 'SharedProps', 'TS'].includes(derive.split('::').at(-1)))
            )
                names.add(type.name);
    return names;
}

export function run(root) {
    const problems = [];
    const names = backendTypeNames(root);
    const files = filesWith(root, 'resources/js', ['.ts', '.vue']).filter(
        (file) => !/\/generated\//.test(file) && !file.startsWith('resources/js/stock-components/'),
    );
    for (const file of files) {
        const text = read(root, file);
        for (const match of text.matchAll(/\b(?:type|interface|enum)\s+([A-Z]\w*)/g)) {
            if (names.has(match[1]))
                problems.push(
                    problem(
                        file,
                        lineOf(text, match.index),
                        `\`${match[1]}\` is written by hand here, and the backend sends it: import the generated one instead`,
                    ),
                );
        }
    }
    return problems;
}
