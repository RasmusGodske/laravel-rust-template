import { existsSync, readdirSync } from 'node:fs';
import { basename } from 'node:path';
import { frontmatter, filesWith, problem, read } from '../lib/files.mjs';
import { isOwnFile, moduleDir, modulePaths, resolveUsePath } from '../lib/modules.mjs';
import { bare, rustFacts } from '../lib/rust-facts.mjs';

export const meta = {
    rule: 'R1',
    name: 'module-dependencies',
    summary:
        'a module, nested ones each on their own, uses only the modules (by full path, `identity/user`) and crates its README declares, declares nothing it does not use, and depends only downwards through the levels, and a `support/` module never depends on a module outside `support/`',
    fix: 'add the dependency to depends_on in the module README with a reason, naming the module by its full path (or stop using it); dependencies must not form a cycle',
};

/** Crates every module may use without saying so: the language, the framework and the template's own tooling. */
const BASELINE_CRATES = new Set([
    'std',
    'core',
    'alloc',
    'crate',
    'self',
    'super',
    'laravel',
    'serde',
    'serde_json',
    'thiserror',
    'tracing',
    'ts_rs',
    'laravel_rust_wayfinder',
    'tokio',
]);

/**
 * The levels, lowest first. A module depends on its own level or lower, never higher, and nothing depends on tooling:
 *   foundation  what every module stands on (the actor, the activity log, jobs, mail, security headers)
 * A group module (`identity`, `support`) has a level too. A module may use its own children; using an ancestor group is no
 * dependency, and depending on a group is not depending on what is inside it.
 *   platform    who someone is and how they get in (users, authentication, tokens, MCP apps)
 *   feature     what the app does for people (cars, the admin pages, the MCP server, the shell)
 *   tooling     what only tests and the build use
 */
export const LEVELS = ['foundation', 'platform', 'feature', 'tooling'];

export function run(root) {
    const problems = [];
    const modules = modulePaths(root);
    const known = new Set(modules);
    const graph = new Map();
    const facts = rustFacts(root, ['src/modules']);
    const levelOf = new Map();
    for (const name of modules) {
        const dir = moduleDir(name);
        const readme = `${dir}/README.md`;
        const data = existsSync(`${root}/${readme}`) ? frontmatter(read(root, readme)) : null;
        const declared = Array.isArray(data?.depends_on) ? data.depends_on : [];
        const declaredModules = new Set(declared.filter((entry) => entry?.module).map((entry) => entry.module));
        const declaredCrates = new Set(
            declared.filter((entry) => entry?.crate).map((entry) => entry.crate.replace(/-/g, '_')),
        );
        const level = data?.level;
        if (!LEVELS.includes(level))
            problems.push(problem(readme, 1, `frontmatter has no level (one of ${LEVELS.join(', ')})`));
        levelOf.set(name, level);
        if (name === 'support' && level !== undefined && level !== 'foundation')
            problems.push(
                problem(readme, 1, 'the support group is level foundation: support never depends on a domain'),
            );
        for (const entry of declaredModules)
            if (!known.has(entry))
                problems.push(
                    problem(
                        readme,
                        1,
                        `depends_on names module \`${entry}\`, which does not exist (name a module by its full path, like \`identity/user\`)`,
                    ),
                );
        const usedModules = new Set();
        const usedCrates = new Set();
        // The module's own files; a nested module is checked on its own.
        for (const file of filesWith(root, dir, ['.rs']).filter((file) => isOwnFile(file, name))) {
            const found = facts.get(file);
            if (!found || found.error) continue;
            // `use views::X` inside a module names a sibling file, not a crate.
            const siblings = new Set(
                readdirSync(`${root}/${file.slice(0, file.lastIndexOf('/'))}`).map((entry) =>
                    entry.replace(/\.rs$/, ''),
                ),
            );
            siblings.add(basename(file).replace(/\.rs$/, ''));
            // A module is named in a `use` or in a path written out in the code.
            const named = [
                ...found.uses,
                ...found.paths.map((path) => ({ path: bare(path.path), line: path.line })),
            ].filter((use) => use.path.startsWith('crate::modules::'));
            for (const { path: usePath, line } of named) {
                const hit = resolveUsePath(usePath, known);
                if (!hit) continue;
                const other = hit.module;
                // Itself, or an ancestor group the module sits in: no edge.
                if (other === name || name.startsWith(`${other}/`)) continue;
                usedModules.add(other);
                if (name.startsWith('support/') && other !== 'support' && !other.startsWith('support/'))
                    problems.push(
                        problem(
                            file,
                            line,
                            `the support module \`${name}\` uses \`${other}\`, which is outside support/: support never depends on a domain (if it needs a domain's words or data it belongs inside that domain)`,
                        ),
                    );
                if (
                    name.startsWith('support/runtime') &&
                    (other.startsWith('support/testing') || other.startsWith('support/development'))
                )
                    problems.push(
                        problem(
                            file,
                            line,
                            `the runtime support module \`${name}\` uses \`${other}\`: what the running app needs never depends on testing or development support`,
                        ),
                    );
                if (!declaredModules.has(other))
                    problems.push(
                        problem(file, line, `uses module \`${other}\`, which ${readme} does not list in depends_on`),
                    );
            }
            for (const crate of declaredCrates)
                if ([...found.uses, ...found.paths].some((use) => bare(use.path).split('::')[0] === crate))
                    usedCrates.add(crate);
            for (const use of found.uses) {
                const crate = use.path.replace(/^::/, '').split('::')[0];
                if (BASELINE_CRATES.has(crate) || siblings.has(crate)) continue;
                usedCrates.add(crate);
                if (!declaredCrates.has(crate))
                    problems.push(
                        problem(file, use.line, `uses crate \`${crate}\`, which ${readme} does not list in depends_on`),
                    );
            }
        }
        for (const entry of declaredModules)
            if (!usedModules.has(entry))
                problems.push(
                    problem(readme, 1, `depends_on lists module \`${entry}\`, which the module does not use`),
                );
        for (const entry of declaredCrates)
            if (!usedCrates.has(entry))
                problems.push(problem(readme, 1, `depends_on lists crate \`${entry}\`, which the module does not use`));
        graph.set(name, [...usedModules]);
    }
    // Dependencies point down the levels: a foundation never knows a feature, and nothing knows the tooling.
    for (const [name, used] of graph) {
        for (const other of used) {
            if (!levelOf.has(other)) continue;
            const from = LEVELS.indexOf(levelOf.get(name));
            const to = LEVELS.indexOf(levelOf.get(other));
            if (from >= 0 && to > from)
                problems.push(
                    problem(
                        `${moduleDir(name)}/README.md`,
                        1,
                        `the ${levelOf.get(name)} module \`${name}\` depends on \`${other}\`, a ${levelOf.get(other)} module: dependencies point down the levels (${LEVELS.join(' < ')})`,
                    ),
                );
        }
    }
    // Dependencies point one way: a cycle means two modules are one.
    const state = new Map();
    const visit = (name, trail) => {
        if (state.get(name) === 'done') return;
        if (state.get(name) === 'open') {
            problems.push(
                problem('src/modules', 0, `modules depend on each other in a cycle: ${[...trail, name].join(' -> ')}`),
            );
            return;
        }
        state.set(name, 'open');
        for (const next of graph.get(name) ?? []) if (graph.has(next)) visit(next, [...trail, name]);
        state.set(name, 'done');
    };
    for (const name of graph.keys()) visit(name, []);
    return problems;
}
