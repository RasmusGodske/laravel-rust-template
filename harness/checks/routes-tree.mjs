import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { filesWith, problem } from '../lib/files.mjs';
import { bare, rustFacts } from '../lib/rust-facts.mjs';
import { KINDS, PRIVATE_ROLES, modulePaths, moduleDir } from '../lib/modules.mjs';

export const meta = {
    rule: 'R7',
    name: 'routes-tree',
    summary:
        'every route is in `src/routes/{web,api,webhooks,mcp}/`: each folder has a `mod.rs` barrel that alone sets groups, prefixes and middleware, route files list routes and point only at `public::handlers::<their kind>`, no module has routes of its own, the web folder mirrors the URL tree (`public.rs`, `dev.rs`, `auth/`, `app/`, `adm/`, `mobile/{auth,app}/`), and nothing, a barrel included, removes the middleware a parent prefix added',
    fix: 'put the route in the file of its domain under src/routes/<kind>/, set prefixes and middleware only in that folder`s mod.rs, and point at `<module>::public::handlers::<kind>::<handler>` with the kind of the folder',
};

/** What the web folder holds beside its barrel: files for public content and local tools, a folder per area. The folders mirror the URL tree. */
const WEB_FILES = ['public.rs', 'dev.rs'];
const WEB_FOLDERS = ['auth', 'app', 'adm', 'mobile', 'mobile/auth', 'mobile/app'];
/** A route never removes what a parent prefix added: nowhere in the app is middleware taken away. */
const REMOVES_MIDDLEWARE = new Set(['without_middleware', 'exclude_middleware']);
const BARREL_ONLY = new Set(['prefix', 'middleware', 'without_middleware', 'domain']);

export function run(root) {
    const problems = [];
    if (existsSync(join(root, 'src/routes.rs')))
        problems.push(
            problem('src/routes.rs', 0, 'the single routes file is gone: routes live in the tree src/routes/<kind>/'),
        );
    for (const path of modulePaths(root)) {
        const old = `${moduleDir(path)}/routes`;
        if (existsSync(join(root, old)))
            problems.push(
                problem(
                    old,
                    0,
                    'a module has no routes of its own: list them in src/routes/<kind>/ and point at `public::handlers`',
                ),
            );
    }
    if (!existsSync(join(root, 'src/routes')))
        return [...problems, problem('src/routes', 0, 'the routes tree is missing')];

    for (const entry of readdirSync(join(root, 'src/routes')).sort()) {
        const isFolder = statSync(join(root, 'src/routes', entry)).isDirectory();
        if (isFolder ? !KINDS.includes(entry) : entry !== 'mod.rs')
            problems.push(
                problem(`src/routes/${entry}`, 0, `only mod.rs and the folders ${KINDS.join(', ')} sit in src/routes`),
            );
    }
    const facts = rustFacts(root, ['src']);
    const barrel = facts.get('src/routes/mod.rs');
    if (barrel === undefined) problems.push(problem('src/routes', 0, 'src/routes/mod.rs is missing'));
    for (const kind of KINDS) {
        const dir = `src/routes/${kind}`;
        if (!existsSync(join(root, dir))) {
            problems.push(problem(dir, 0, `the ${kind} folder is missing`));
            continue;
        }
        if (!existsSync(join(root, dir, 'mod.rs')))
            problems.push(problem(dir, 0, `${dir}/mod.rs, the barrel, is missing`));
        if (
            barrel !== undefined &&
            !barrel.mods.some((declared) => declared.name === kind && declared.public && !declared.inline)
        )
            problems.push(problem('src/routes/mod.rs', 0, `\`pub mod ${kind};\` is not declared here`));
        for (const file of filesWith(root, dir, ['.rs'])) {
            const found = facts.get(file);
            if (!found || found.error) continue;
            const isBarrel = file.endsWith('/mod.rs');
            if (!isBarrel) {
                const barrelOnly = [
                    ...found.calls
                        .filter((call) => call.kind === 'method' && BARREL_ONLY.has(call.name))
                        .map((call) => ({ line: call.line, what: `.${call.name}(` })),
                    ...found.paths
                        .filter((path) => bare(path.path).split('::').includes('Throttle'))
                        .map((path) => ({ line: path.line, what: 'Throttle' })),
                ];
                for (const match of barrelOnly)
                    problems.push(
                        problem(
                            file,
                            match.line,
                            `a route file sets \`${match.what}\`: groups, prefixes, middleware and rate limits are set once, in the mod.rs barrel of the folder`,
                        ),
                    );
                // A route file is declared by the mod.rs beside it, or its routes do not exist.
                const parts = file.split('/');
                const name = parts.pop().replace(/\.rs$/, '');
                const sibling = `${parts.join('/')}/mod.rs`;
                if (
                    existsSync(join(root, sibling)) &&
                    !facts.get(sibling)?.mods.some((declared) => declared.name === name)
                )
                    problems.push(
                        problem(file, 0, `never declared in ${sibling} (\`mod ${name};\`), so its routes do not exist`),
                    );
            }
            const named = [...found.uses, ...found.paths.map((path) => ({ path: bare(path.path), line: path.line }))];
            for (const { path, line } of named) {
                const handlers = /(?:^|::)(public::)?handlers::(\w+)/.exec(path);
                if (handlers) {
                    if (!handlers[1])
                        problems.push(
                            problem(
                                file,
                                line,
                                'points at handlers without `public::`: write `<module>::public::handlers::' +
                                    kind +
                                    '::<handler>`',
                            ),
                        );
                    else if (handlers[2] !== kind)
                        problems.push(
                            problem(
                                file,
                                line,
                                `a route file in ${kind}/ points at \`handlers::${handlers[2]}\`: only \`handlers::${kind}\``,
                            ),
                        );
                }
                if (path.startsWith('crate::modules::')) {
                    const role = path.split('::').find((segment) => PRIVATE_ROLES.includes(segment));
                    if (role && !/::public::/.test(path))
                        problems.push(
                            problem(
                                file,
                                line,
                                `reaches \`${role}\` of a module: the routes tree uses a module only through \`public\``,
                            ),
                        );
                }
            }
        }
    }
    for (const file of WEB_FILES)
        if (existsSync(join(root, 'src/routes/web')) && !existsSync(join(root, 'src/routes/web', file)))
            problems.push(problem(`src/routes/web/${file}`, 0, `the web folder has no ${file}`));
    for (const folder of WEB_FOLDERS)
        if (existsSync(join(root, 'src/routes/web')) && !existsSync(join(root, 'src/routes/web', folder, 'mod.rs')))
            problems.push(
                problem(
                    `src/routes/web/${folder}`,
                    0,
                    `the web folder has no ${folder}/ (with a mod.rs, its barrel): the folders mirror the URL tree, one per area and protection segment`,
                ),
            );
    for (const [file, found] of facts) {
        for (const call of found.calls ?? []) {
            if (call.kind === 'method' && REMOVES_MIDDLEWARE.has(call.name))
                problems.push(
                    problem(
                        file,
                        call.line,
                        `\`.${call.name}(\` takes a parent prefix's middleware away from a route. A route that must not have it does not belong under that prefix`,
                    ),
                );
        }
    }
    return problems;
}
