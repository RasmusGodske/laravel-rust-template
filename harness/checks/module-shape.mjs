import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { frontmatter, problem, read } from '../lib/files.mjs';
import { bare, parseProblems, rustFacts } from '../lib/rust-facts.mjs';
import { KINDS, PRIVATE_ROLES, ROLE_FOLDERS, modulePaths, moduleDir, pascal, resolveUsePath } from '../lib/modules.mjs';

export const meta = {
    rule: 'R1',
    name: 'module-shape',
    summary:
        'every module, nested ones too, is a folder with a README, role folders from the closed list with their file-name suffixes, one public type per file (a module with an authorization service has one `data/<module>_refusal_reason.rs`), plain `pub` only where `public/` names the item, and other modules import only its root or `public`',
    fix: 'give the module a README.md (description, level, depends_on) and a mod.rs; put each file in the role folder its job names (docs/module-layout.md), name it with the folder`s suffix, give it the one type or handler its name says, keep items `pub(in crate::modules::<path>)` unless `public/` names them, and import other modules only through their root or `public`',
};

const JUNK = new Set(['helpers', 'utils', 'common', 'shared', 'misc']);
/** Submodules a module may publish with `pub mod`: the surface other modules and the routes tree reach, and the nested modules. */
const PUBLIC_SUBMODULES = new Set(['public', 'modules']);
/** Name endings that say a thing is a junk drawer by another name. */
const BANNED_ENDINGS = ['_write_service', '_manager', '_helper', '_repository'];
/** The file-name suffix of a role folder (before `.rs`). */
const SUFFIX = {
    views: '_view_data',
    data_views: '_data_view',
    services: '_service',
};
/** Of those, the ones whose every file must hold its type (the others may hold a registration, a constant or a function). */
const TYPE_ROLES = new Set(['services', 'models', 'data', 'views', 'data_views']);
/** Role folders whose files each hold one public type named after the file. */
const ONE_TYPE_ROLES = new Set([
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
]);

/**
 * The only things that may sit outside a module: the true entry points, in this one list. Everything else, a config
 * section, a test helper, a workaround, a shared frame, a generated runtime, is a module or lives in one.
 */
export const ENTRY_POINTS = {
    src: { files: ['main.rs', 'lib.rs', 'app.rs', 'schedule.rs'], folders: ['config', 'modules', 'routes'] },
    'resources/js': { files: ['app.ts'], folders: ['connected-components', 'domain-components', 'stock-components'] },
    'resources/js/connected-components': { files: [], folders: ['modules'] },
    'resources/js/domain-components': { files: [], folders: ['modules'] },
};

function checkEntryPoints(root) {
    const problems = [];
    for (const [dir, allowed] of Object.entries(ENTRY_POINTS)) {
        if (!existsSync(join(root, dir))) continue;
        for (const entry of readdirSync(join(root, dir))) {
            const isFolder = statSync(join(root, dir, entry)).isDirectory();
            if (!(isFolder ? allowed.folders : allowed.files).includes(entry))
                problems.push(
                    problem(
                        join(dir, entry),
                        0,
                        `${isFolder ? 'a folder' : 'a file'} outside every module: put it in the module it belongs to (or make it a module); only ${[...allowed.files, ...allowed.folders].join(', ')} may sit in ${dir}`,
                    ),
                );
        }
    }
    return problems;
}

/** The `.rs` files of `dir` (relative to root), recursively, with the `modules/` folder of a module left out. */
function rustFilesOf(root, dir) {
    const found = [];
    for (const entry of readdirSync(join(root, dir)).sort()) {
        const path = `${dir}/${entry}`;
        if (statSync(join(root, path)).isDirectory()) {
            if (dir.split('/').length > 0 && !(entry === 'modules' && isModuleRoot(dir)))
                found.push(...rustFilesOf(root, path));
        } else if (entry.endsWith('.rs')) found.push(path);
    }
    return found;
}
const isModuleRoot = (dir) => /^src\/modules\/\w+(?:\/modules\/\w+)*$/.test(dir);

const stem = (file) => file.split('/').at(-1).replace(/\.rs$/, '');

/** What the parser found, per file (set at the start of a run). */
let FACTS = new Map();
const factsOf = (file) =>
    FACTS.get(file) ?? {
        fns: [],
        calls: [],
        paths: [],
        uses: [],
        impls: [],
        types: [],
        mods: [],
        items: [],
        visibilities: [],
        consts: [],
    };
const plain = (vis) => vis.replace(/\s+/g, '');

/** The public types of a file (any visibility starting with `pub`), as `{ kind, name }`. */
function publicTypes(file) {
    return factsOf(file)
        .items.filter((item) => ['struct', 'enum', 'trait'].includes(item.kind) && item.vis.startsWith('pub'))
        .map((item) => ({ kind: item.kind, name: item.name, line: item.line }));
}

/** Names that the files under a module's `public/` mention (and what its `mod.rs` re-exports). */
function publicWords(root, dir) {
    const words = new Set();
    const publicDir = `${dir}/public`;
    const modRs = `${dir}/mod.rs`;
    const files = existsSync(join(root, publicDir)) ? rustFilesOf(root, publicDir) : [];
    for (const file of files) {
        const found = factsOf(file);
        for (const path of [...found.uses.map((use) => use.path), ...found.paths.map((path) => bare(path.path))])
            for (const word of path.split('::')) words.add(word);
        for (const item of found.items) words.add(item.name);
        for (const call of found.calls) {
            words.add(call.name);
            for (const arg of call.args) for (const word of bare(arg).split('::')) words.add(word);
        }
        for (const impl of found.impls) words.add(bare(impl.self_ty));
    }
    // The module's own mod.rs re-exports `public::*`; a `pub use` there names things as well.
    for (const use of factsOf(modRs).uses) if (use.public) for (const word of use.path.split('::')) words.add(word);
    return words;
}

function checkRoleFolder(root, dir, role, problems) {
    const folder = `${dir}/${role}`;
    const check = (relative, expectedSuffix, inOnBehalf = false) => {
        const abs = join(root, folder, relative);
        for (const entry of readdirSync(abs).sort()) {
            const path = `${folder}/${relative ? `${relative}/` : ''}${entry}`;
            if (statSync(join(root, path)).isDirectory()) {
                const allowed =
                    role === 'public' ||
                    (role === 'handlers' && relative === '' && KINDS.includes(entry)) ||
                    (role === 'services' && relative === '' && entry === 'on_behalf');
                if (!allowed)
                    problems.push(
                        problem(
                            path,
                            0,
                            role === 'handlers' && relative === ''
                                ? `\`${entry}\` is not a kind of handler: ${KINDS.join(', ')}`
                                : `a folder inside \`${role}/\`: a role folder is flat${role === 'services' ? ' but for `on_behalf/`' : ''}`,
                        ),
                    );
                else if (role !== 'public')
                    check(relative ? `${relative}/${entry}` : entry, undefined, entry === 'on_behalf');
                continue;
            }
            if (!entry.endsWith('.rs') || entry === 'mod.rs') continue;
            const name = entry.replace(/\.rs$/, '');
            for (const ending of BANNED_ENDINGS)
                if (name.endsWith(ending))
                    problems.push(
                        problem(
                            path,
                            0,
                            `\`${name}\` ends in \`${ending}\`: name it for what it does (a base service is <entity>_(query|creation|update|deletion)_service)`,
                        ),
                    );
            if (role === 'public') continue;
            if (role === 'handlers' && relative === '') {
                problems.push(
                    problem(path, 0, 'a handler file must sit in a kind folder: handlers/<web|api|webhooks|mcp>/'),
                );
                continue;
            }
            const suffix = inOnBehalf ? '_on_behalf_service' : SUFFIX[role];
            if (suffix && !name.endsWith(suffix))
                problems.push(
                    problem(
                        path,
                        0,
                        `a file in \`${role}${inOnBehalf ? '/on_behalf' : ''}/\` ends in \`${suffix}\`: rename it \`<name>${suffix}.rs\``,
                    ),
                );
            if (inOnBehalf && name.includes('_authorization_'))
                problems.push(
                    problem(path, 0, 'an authorization service sits in services/, not in services/on_behalf/'),
                );
            if (inOnBehalf === false && role === 'services' && name.endsWith('_on_behalf_service'))
                problems.push(problem(path, 0, 'an on-behalf service sits in services/on_behalf/'));
            const found = factsOf(path);
            if (role === 'handlers') {
                const kind = relative;
                if (kind === 'mcp') {
                    const tools = found.impls.filter(
                        (impl) => impl.trait_name && bare(impl.trait_name).split('::').at(-1) === 'Tool',
                    );
                    if (tools.length !== 1)
                        problems.push(
                            problem(
                                path,
                                1,
                                `an MCP tool file holds exactly one tool (one \`impl Tool for\`), this one has ${tools.length}`,
                            ),
                        );
                } else {
                    const fns = found.items.filter(
                        (item) => item.kind === 'fn' && item.is_async && item.vis.startsWith('pub'),
                    );
                    if (fns.length !== 1)
                        problems.push(
                            problem(
                                path,
                                1,
                                `a handler file holds exactly one \`pub async fn\`, this one has ${fns.length}`,
                            ),
                        );
                    else if (fns[0].name !== name)
                        problems.push(
                            problem(
                                path,
                                fns[0].line,
                                `the handler \`${fns[0].name}\` is named after its file: \`${name}\``,
                            ),
                        );
                }
            } else if (ONE_TYPE_ROLES.has(role)) {
                const types = publicTypes(path);
                const want = pascal(name);
                const own = types.filter((type) => type.name === want);
                if (
                    own.length === 0 &&
                    TYPE_ROLES.has(role) &&
                    types.length === 0 &&
                    !found.items.some(
                        (item) => ['fn', 'const', 'static', 'type'].includes(item.kind) && item.vis.startsWith('pub'),
                    )
                )
                    problems.push(
                        problem(
                            path,
                            1,
                            `the file holds no public type \`${want}\`: one public type per file, named after the file`,
                        ),
                    );
                for (const type of types)
                    if (type.name !== want)
                        problems.push(
                            problem(
                                path,
                                type.line,
                                `a second public ${type.kind} \`${type.name}\`: one public type per file, named after the file (\`${want}\`); give it its own file`,
                            ),
                        );
            }
        }
    };
    check('');
}

/** A module with an authorization service has exactly one refusal-reason enum, `data/<module>_refusal_reason.rs`. */
function checkRefusalReasons(root, relative, path, problems) {
    const last = path.split('/').at(-1);
    const parent = path.split('/').at(-2);
    // Named after the module, or after its parent and itself (`McpAppRefusalReason` in `mcp/app`).
    const expected =
        [`${last}_refusal_reason.rs`, ...(parent ? [`${parent}_${last}_refusal_reason.rs`] : [])]
            .map((name) => `${relative}/data/${name}`)
            .find((candidate) => existsSync(join(root, candidate))) ?? `${relative}/data/${last}_refusal_reason.rs`;
    const servicesDir = join(root, relative, 'services');
    const hasAuthorization =
        existsSync(servicesDir) &&
        readdirSync(servicesDir).some((entry) => entry.endsWith('_authorization_service.rs'));
    if (hasAuthorization && !existsSync(join(root, expected)))
        problems.push(
            problem(
                `${relative}/data`,
                0,
                `the module has an authorization service but no \`data/${last}_refusal_reason.rs\`: its refusal reasons are one enum \`${pascal(last)}RefusalReason\` implementing \`RefusalReason\``,
            ),
        );
    if (path === 'support/runtime/action_check') return;
    for (const file of rustFilesOf(root, relative)) {
        if (file === expected) continue;
        for (const impl of factsOf(file).impls.filter(
            (found) => found.trait_name && bare(found.trait_name).split('::').at(-1) === 'RefusalReason',
        ))
            problems.push(
                problem(
                    file,
                    impl.line,
                    `\`${bare(impl.self_ty)}\` implements RefusalReason outside \`data/${last}_refusal_reason.rs\`: a module's refusal reasons are one enum, \`${pascal(last)}RefusalReason\``,
                ),
            );
    }
}

/** Support holds three groups and nothing else: what the running app needs, what only tests need, what only development needs. */
const SUPPORT_GROUPS = ['runtime', 'testing', 'development'];

function checkSupportGroups(root) {
    const dir = join(root, 'src/modules/support/modules');
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
        .filter((name) => statSync(join(dir, name)).isDirectory() && !SUPPORT_GROUPS.includes(name))
        .map((name) =>
            problem(
                `src/modules/support/modules/${name}`,
                0,
                `\`support/${name}\` is not one of the support groups (${SUPPORT_GROUPS.join(', ')}): place it by what breaks if you delete it`,
            ),
        );
}

export function run(root) {
    FACTS = rustFacts(root, ['src/modules']);
    // A file the parser cannot read would hide its violations from every check: say so.
    const unreadable = parseProblems(rustFacts(root, ['src', 'tests', 'database']));
    const problems = [...unreadable, ...checkEntryPoints(root), ...checkSupportGroups(root)];
    const modulesDir = join(root, 'src/modules');
    const declared = existsSync(join(modulesDir, 'mod.rs')) ? read(root, 'src/modules/mod.rs') : '';
    const paths = modulePaths(root);
    const known = new Set(paths);

    for (const path of paths) {
        const relative = moduleDir(path);
        const dir = join(root, relative);
        if (!path.includes('/') && !new RegExp(`^\\s*pub\\s+mod\\s+${path}\\s*;`, 'm').test(declared))
            problems.push(problem('src/modules/mod.rs', 0, `module \`${path}\` is not declared here`));
        const readme = join(relative, 'README.md');
        if (!existsSync(join(root, readme))) {
            problems.push(problem(relative, 0, 'the module has no README.md'));
        } else {
            const data = frontmatter(read(root, readme));
            if (!data) problems.push(problem(readme, 1, 'the README has no valid frontmatter'));
            else {
                if (typeof data.description !== 'string' || data.description.trim() === '')
                    problems.push(problem(readme, 1, 'frontmatter has no description'));
                if (!Array.isArray(data.depends_on))
                    problems.push(problem(readme, 1, 'frontmatter has no depends_on list (an empty list is fine)'));
                else {
                    for (const entry of data.depends_on) {
                        if (!entry || (!entry.module && !entry.crate))
                            problems.push(problem(readme, 1, 'a depends_on entry names neither a module nor a crate'));
                        else if (typeof entry.reason !== 'string' || entry.reason.trim() === '')
                            problems.push(
                                problem(readme, 1, `depends_on ${entry.module ?? entry.crate} has no reason`),
                            );
                    }
                }
            }
        }
        const modRs = join(relative, 'mod.rs');
        if (!existsSync(join(root, modRs))) {
            problems.push(problem(relative, 0, 'the module has no mod.rs'));
        } else {
            for (const declared of factsOf(modRs).items.filter((item) => item.kind === 'mod' && item.vis === 'pub')) {
                if (!PUBLIC_SUBMODULES.has(declared.name)) {
                    problems.push(
                        problem(
                            modRs,
                            declared.line,
                            `\`pub mod ${declared.name}\` opens the module's internals: keep it private and re-export only what other modules need through \`public\``,
                        ),
                    );
                }
            }
        }
        for (const entry of readdirSync(dir).sort()) {
            const entryPath = join(relative, entry);
            if (!statSync(join(dir, entry)).isDirectory()) {
                if (entry.endsWith('.rs') && entry !== 'mod.rs')
                    problems.push(
                        problem(
                            entryPath,
                            0,
                            'a loose .rs file in a module: only mod.rs sits at the root, the rest goes in a role folder',
                        ),
                    );
                continue;
            }
            if (entry === 'routes') {
                problems.push(
                    problem(
                        entryPath,
                        0,
                        'a module has no routes folder: routes live in src/routes/<kind>/ and point at `public::handlers`',
                    ),
                );
            } else if (entry === 'translations') {
                // Fluent files, one per language: the `translations` check says what they hold.
            } else if (!ROLE_FOLDERS.includes(entry)) {
                problems.push(
                    problem(
                        entryPath,
                        0,
                        JUNK.has(entry)
                            ? `\`${entry}\` is a junk-drawer folder name: name the folder after what it holds`
                            : `\`${entry}\` is not a role folder (${ROLE_FOLDERS.join(', ')})`,
                    ),
                );
            } else if (entry !== 'modules') checkRoleFolder(root, relative, entry, problems);
        }
        checkRefusalReasons(root, relative, path, problems);
        const visible = publicWords(root, relative);
        // Visibility, over the module's own files.
        for (const file of rustFilesOf(root, relative)) {
            const found = factsOf(file);
            for (const visibility of found.visibilities)
                if (plain(visibility.text) === 'pub(crate)')
                    problems.push(
                        problem(
                            file,
                            visibility.line,
                            '`pub(crate)` is forbidden: use `pub(in crate::modules::<path>)` or `pub(super)`',
                        ),
                    );
            const inRoleFile =
                /\/(?:handlers|services|models|data|views|data_views|events|jobs|commands|middleware|config)\//.test(
                    file.slice(relative.length),
                );
            // Handlers are `pub` so the routes tree reaches them through `public::handlers::<kind>`, and a model is `pub`
            // for the ORM; neither is a thing other modules may name (the routes-tree check and the models rule guard that).
            if (!inRoleFile || file.endsWith('/mod.rs') || /\/(?:handlers|models)\//.test(file.slice(relative.length)))
                continue;
            for (const item of found.items.filter(
                (entry) => entry.vis === 'pub' && ['fn', 'struct', 'enum', 'trait', 'type'].includes(entry.kind),
            )) {
                if (!visible.has(item.name))
                    problems.push(
                        problem(
                            file,
                            item.line,
                            `\`${item.name}\` is plain \`pub\` but no file under public/ names it: make it \`pub(in crate::modules::${path.split('/').join('::modules::')})\` or publish it`,
                        ),
                    );
            }
        }
        // `models/` never leave the module.
        const modelNames = new Set();
        if (existsSync(join(dir, 'models')))
            for (const file of readdirSync(join(dir, 'models')))
                if (file.endsWith('.rs') && file !== 'mod.rs') modelNames.add(pascal(file.replace(/\.rs$/, '')));
        const publishing = [
            ...(existsSync(join(dir, 'public')) ? rustFilesOf(root, `${relative}/public`) : []),
            ...(existsSync(join(dir, 'mod.rs')) ? [`${relative}/mod.rs`] : []),
        ];
        for (const file of publishing) {
            const found = factsOf(file);
            const flagged = new Set();
            for (const use of found.uses.filter((entry) => entry.public)) {
                const names = use.path.split('::');
                if (names.includes('models') || names.some((word) => modelNames.has(word))) {
                    flagged.add(use.line);
                    problems.push(
                        problem(
                            file,
                            use.line,
                            'a model is published: models are database rows and never leave the module, publish a data type or a view instead',
                        ),
                    );
                }
            }
            if (file.includes('/public/'))
                for (const use of [
                    ...found.uses,
                    ...found.paths.map((path) => ({ path: bare(path.path), line: path.line })),
                ])
                    if (
                        use.path.split('::').includes('models') &&
                        use.path.split('::').indexOf('models') < use.path.split('::').length - 1 &&
                        !flagged.has(use.line)
                    )
                        problems.push(
                            problem(file, use.line, 'public/ reaches into models: models never leave the module'),
                        );
        }
        // Imports of other modules go through the root or `public`.
        for (const file of rustFilesOf(root, relative)) {
            const found = factsOf(file);
            const named = [
                ...found.uses,
                ...found.paths.map((use) => ({ path: bare(use.path), line: use.line })),
            ].filter((use) => use.path.startsWith('crate::modules::'));
            for (const { path: usePath, line } of named) {
                const hit = resolveUsePath(usePath, known);
                if (!hit || hit.module === path) continue;
                const role = PRIVATE_ROLES.includes(hit.rest[0]) ? hit.rest[0] : undefined;
                if (role)
                    problems.push(
                        problem(
                            file,
                            line,
                            `imports \`${role}\` of module \`${hit.module}\`: another module is reached only through its root or \`public\``,
                        ),
                    );
            }
        }
    }
    return problems;
}
