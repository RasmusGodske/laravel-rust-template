import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** The role folders a module may hold, and nothing else. `public` and `modules` are the surface and the nesting. */
export const ROLE_FOLDERS = [
    'handlers',
    'services',
    'models',
    'data',
    'views',
    'data_views',
    'events',
    'jobs',
    'commands',
    'middleware',
    'config',
    'public',
    'modules',
];

/** The role folders other modules may never import from: everything but `public` and `modules`. */
export const PRIVATE_ROLES = ROLE_FOLDERS.filter((name) => name !== 'public' && name !== 'modules');

/** The kinds of entry a handler can be, which are also the folders of the routes tree. */
export const KINDS = ['web', 'api', 'webhooks', 'mcp'];

/** The folder of module `path` (`identity/user`) relative to the root: `src/modules/identity/modules/user`. */
export function moduleDir(path) {
    return `src/modules/${path.split('/').join('/modules/')}`;
}

/** The names of the top-level modules under `src/modules/` of `root`, sorted. */
export function moduleNames(root) {
    const dir = join(root, 'src/modules');
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
        .filter((name) => statSync(join(dir, name)).isDirectory())
        .sort();
}

/** The paths of every module, nested ones included (`identity`, `identity/user`, ...), sorted, parents before children. */
export function modulePaths(root) {
    const found = [];
    const visit = (path) => {
        found.push(path);
        const nested = join(root, moduleDir(path), 'modules');
        if (!existsSync(nested)) return;
        for (const name of readdirSync(nested).sort())
            if (statSync(join(nested, name)).isDirectory()) visit(`${path}/${name}`);
    };
    for (const name of moduleNames(root)) visit(name);
    return found;
}

/**
 * The module a file under src/modules belongs to, and the rest of its path inside it:
 * `src/modules/a/modules/b/services/x.rs` is `{ module: 'a/b', rest: ['services', 'x.rs'] }`.
 */
export function moduleOfFile(file) {
    const parts = file.split('/');
    if (parts[0] !== 'src' || parts[1] !== 'modules' || parts.length < 3) return undefined;
    const segments = [parts[2]];
    let index = 3;
    while (parts[index] === 'modules' && index + 1 < parts.length - 1) {
        segments.push(parts[index + 1]);
        index += 2;
    }
    return { module: segments.join('/'), rest: parts.slice(index) };
}

/** Whether `file` is directly in module `path`, not in one of its nested modules. */
export function isOwnFile(file, path) {
    return moduleOfFile(file)?.module === path;
}

/**
 * The module a `crate::modules::a::modules::b::X` path names: the longest module path among `known`, and what follows
 * it (`rest`). `crate::modules::identity::modules::user::public::X` is `identity/user` with rest `['public', 'X']`.
 */
export function resolveUsePath(usePath, known) {
    const segments = usePath
        .replace(/^crate::modules::/, '')
        .split('::')
        .filter(Boolean);
    const set = known instanceof Set ? known : new Set(known);
    let best;
    let path = '';
    let index = 0;
    while (index < segments.length) {
        if (path === '') {
            path = segments[0];
            index = 1;
        } else if (segments[index] === 'modules' && index + 1 < segments.length) {
            path = `${path}/${segments[index + 1]}`;
            index += 2;
        } else break;
        if (set.has(path)) best = { module: path, rest: segments.slice(index) };
    }
    return best;
}

/** Every `crate::modules::...` path in `text` with its index, to feed `resolveUsePath`. */
export function* usePaths(text) {
    for (const match of text.matchAll(/\bcrate::modules::\w+(?:::modules::\w+)*(?:::\w+)*/g))
        yield { path: match[0], index: match.index };
}

/** `user_session` becomes `UserSession`: the prefix every type a module owns starts with. */
export function pascal(name) {
    return name
        .split('_')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join('');
}

/**
 * The module that owns the type `typeName`, by its prefix, or undefined. A module owns the types that start with its own
 * name (`Car`) or with its parent's and its own (`McpApp` for `mcp/app`). The longest prefix wins.
 */
export function ownerOfType(typeName, modules) {
    const prefixesOf = (path) => {
        const parts = path.split('/');
        const found = [pascal(parts[parts.length - 1])];
        if (parts.length > 1) found.push(pascal(parts[parts.length - 2]) + found[0]);
        return found;
    };
    const owners = [];
    for (const path of modules)
        for (const prefix of prefixesOf(path))
            if (typeName.startsWith(prefix) && /^[A-Z]/.test(typeName.slice(prefix.length) || 'A'))
                owners.push({ path, length: prefix.length });
    owners.sort((a, b) => b.length - a.length);
    return owners[0]?.path;
}
