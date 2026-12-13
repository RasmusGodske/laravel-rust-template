import { problem } from '../lib/files.mjs';
import { modulePaths, moduleOfFile, resolveUsePath } from '../lib/modules.mjs';
import { bare, rustFacts } from '../lib/rust-facts.mjs';

export const meta = {
    rule: 'R12',
    name: 'event-keys',
    summary:
        'an activity event key is declared once, starts with the name of the module that declares it, and the activity module imports no other module',
    fix: 'rename the key (`<module>.<what_happened>`) so it is declared once, in its own module`s activity.rs',
};

export function run(root) {
    const problems = [];
    const seen = new Map();
    const known = new Set(modulePaths(root));
    for (const [file, facts] of rustFacts(root, ['src/modules'])) {
        if (facts.error) continue;
        const owner = moduleOfFile(file)?.module ?? '';
        // A nested module's keys start with its own name: `identity/user` declares `user.created`.
        const module = owner.split('/').at(-1);
        const keys = [
            ...facts.consts
                .filter((item) => item.name === 'KEY' && item.value !== null && /'static\s*str/.test(item.ty))
                .map((item) => [item.value, item.line]),
            ...facts.calls
                .filter((call) => call.kind === 'macro' && call.name === 'simple_event' && call.strings.length > 0)
                .map((call) => [call.strings[0], call.line]),
        ];
        for (const [key, line] of keys) {
            if (seen.has(key))
                problems.push(problem(file, line, `the event key \`${key}\` is also declared at ${seen.get(key)}`));
            else seen.set(key, `${file}:${line}`);
            if (
                module !== 'activity' &&
                !key.startsWith(`${module}.`) &&
                !key.startsWith(`${owner.replace(/\//g, '_')}.`)
            )
                problems.push(
                    problem(
                        file,
                        line,
                        `the event key \`${key}\` should start with \`${module}.\`: an event belongs to its module`,
                    ),
                );
        }
        if (owner === 'activity') {
            for (const { path, line } of [
                ...facts.uses,
                ...facts.paths.map((found) => ({ path: bare(found.path), line: found.line })),
            ]) {
                if (!path.startsWith('crate::modules::')) continue;
                const hit = resolveUsePath(path, known);
                if (hit && !['identity/actor', 'activity'].includes(hit.module) && !hit.module.startsWith('support/'))
                    problems.push(
                        problem(
                            file,
                            line,
                            `the activity module imports \`${hit.module}\`: it knows no other module's events`,
                        ),
                    );
            }
        }
    }
    return problems;
}
