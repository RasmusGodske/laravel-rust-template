// npm run new-page -- <module> <Name> [--path <address>] [--title "Words"] [--da "Titel"] [--dry-run]
//
// Adds a page with everything it needs, empty but valid: the handler, the data view and the view data, the route, the translations in both languages, the pure page with its
// fixtures and its test, the connected twin, the page's browser test (page object and smoke test) and a test that it opens. `<module>` is where it lives (`car`, `identity/user`),
// `<Name>` what it is called (`summary`, `monthly report`); it is mounted at `/app/<name in kebab case>` unless `--path` says another address. Then it formats and generates the
// types where the tools are, and says what to write next.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { namesFor } from './names.mjs';
import { pieces } from './pieces.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function parse(argv) {
    const options = { dryRun: false, finish: true, root: ROOT };
    const positional = [];
    for (let at = 0; at < argv.length; at += 1) {
        const argument = argv[at];
        if (argument === '--dry-run') options.dryRun = true;
        else if (argument === '--no-finish') options.finish = false;
        else if (argument === '--path') options.path = argv[++at];
        else if (argument === '--title') options.title = argv[++at];
        else if (argument === '--da') options.da = argv[++at];
        else if (argument === '--root') options.root = argv[++at];
        else if (argument.startsWith('--')) throw new Error(`unknown option ${argument}`);
        else positional.push(argument);
    }
    if (positional.length !== 2)
        throw new Error(
            'usage: npm run new-page -- <module> <Name> [--path <address>] [--title "Words"] [--da "Titel"] [--dry-run]',
        );
    [options.module, options.name] = positional;
    return options;
}

/** The changes to existing files, kept in memory until all are made: a file is changed by more than one. */
function editor(root) {
    const pending = new Map();
    const read = (path) =>
        pending.get(path) ?? (existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8') : '');
    return {
        pending,
        read,
        /** Add lines to a file unless it has them already (after a given line, else at the end); a file that is not there is made. */
        addLines(path, lines, { after = null } = {}) {
            const text = read(path);
            const missing = lines.filter((line) => !text.includes(line));
            if (missing.length === 0) return;
            const next =
                after && text.includes(after)
                    ? text.replace(after, `${after}${missing.join('\n')}\n`)
                    : `${text}${text && !text.endsWith('\n') ? '\n' : ''}${missing.join('\n')}\n`;
            pending.set(path, next);
        },
        replace(path, from, to) {
            pending.set(path, read(path).replace(from, to));
        },
    };
}

function main() {
    const options = parse(process.argv.slice(2));
    const { root } = options;
    const n = namesFor({ module: options.module, name: options.name, path: options.path, title: options.title });
    if (!existsSync(join(root, n.moduleDir, 'mod.rs')))
        throw new Error(
            `there is no module \`${n.moduleDir}\`: name the module the page belongs to (the modules are in src/modules)`,
        );
    if (
        !existsSync(join(root, n.moduleDir, 'handlers/web/mod.rs')) ||
        !existsSync(join(root, n.moduleDir, 'public/mod.rs'))
    )
        throw new Error(
            `the module \`${n.moduleDir}\` has no web handlers yet: give it a \`handlers/web/mod.rs\` and a \`public/mod.rs\` that names them, as the sample module does`,
        );
    const { files, translations } = pieces(n, { da: options.da });

    const taken = Object.keys(files).filter((path) => existsSync(join(root, path)));
    if (taken.length > 0) throw new Error(`the page exists already (${taken[0]} is there): pick another name`);

    const edit = editor(root);
    // The module's own files.
    edit.addLines(`${n.moduleDir}/handlers/web/mod.rs`, [`mod ${n.snake};`, `pub use ${n.snake}::${n.snake};`]);
    edit.addLines(`${n.moduleDir}/data_views/mod.rs`, [
        `mod ${n.fileStem}_data_view;`,
        `pub(in ${n.crateModule}) use ${n.fileStem}_data_view::${n.dataViewType};`,
    ]);
    edit.addLines(`${n.moduleDir}/views/mod.rs`, [
        `mod ${n.fileStem}_view_data;`,
        `pub(in ${n.crateModule}) use ${n.fileStem}_view_data::${n.viewDataType};`,
    ]);
    for (const role of ['data_views', 'views'])
        if (!new RegExp(`^mod ${role};`, 'm').test(edit.read(`${n.moduleDir}/mod.rs`)))
            edit.addLines(`${n.moduleDir}/mod.rs`, [`mod ${role};`]);
    edit.addLines(`${n.moduleDir}/translations/en.ftl`, [translations.en.trimEnd()]);
    edit.addLines(`${n.moduleDir}/translations/da.ftl`, [translations.da.trimEnd()]);
    edit.addLines(`${n.testsDir}/mod.rs`, [`mod ${n.snake}_page;`]);
    // The screenshot tool shows every page on a desktop and on a phone: one entry for the new page.
    edit.addLines(
        'harness/dev/screenshot-pages.mjs',
        [
            `    { page: '${n.pascal}', name: '${n.moduleSnake.replaceAll('_', '-')}-${n.kebab}', as: 'admin', path: '/app/${n.address}' },`,
        ],
        {
            after: 'export const PAGES = [\n',
        },
    );
    // The route: one file of its own in the app's routes, mounted under its address.
    edit.addLines('src/routes/web/app/mod.rs', [`mod ${n.snake};`], { after: 'mod mcp_authorization;\n' });
    if (!edit.read('src/routes/web/app/mod.rs').includes(`prefix("/${n.address}")`))
        edit.replace(
            'src/routes/web/app/mod.rs',
            'pub fn routes(route: &mut Router) {\n',
            `pub fn routes(route: &mut Router) {\n    route.prefix("/${n.address}").group(${n.snake}::routes);\n`,
        );
    const folded = edit.pending;

    if (options.dryRun) {
        console.log(`Would add ${Object.keys(files).length} files and change ${folded.size}:`);
        for (const path of Object.keys(files)) console.log(`  + ${path}`);
        for (const path of folded.keys()) console.log(`  ~ ${path}`);
        return;
    }
    for (const [path, text] of [...Object.entries(files), ...folded]) {
        mkdirSync(dirname(join(root, path)), { recursive: true });
        writeFileSync(join(root, path), text);
    }
    if (options.finish) finish(root);
    console.log(`Added the page "${n.title}" at /app/${n.address} (${n.pageId}): ${Object.keys(files).length} files, ${folded.size} changed.

What is left for you:
  1. Say what the page is for: its purpose comment (\`${n.pascal}PurePage.vue\`), the reasons in order, and its texts in both translation files.
  2. Give it what it shows: ask the on-behalf services in \`${n.dataViewType}\`, add the fields to \`${n.viewDataType}\`, then \`npm run types:generate\`.
  3. Link the page from where a person finds it (the navigation is in \`src/modules/web_shell\`), and name the UX decisions it rests on instead of \`empty-display.nothing-yet\`.
  4. \`npm run qa\`.`);
}

function finish(root) {
    const steps = [
        ['cargo', ['fmt']],
        ['npx', ['prettier', '--write', 'resources', 'tests']],
        ['bash', ['harness/typegen/generate.sh']],
    ];
    for (const [program, args] of steps) {
        const result = spawnSync(program, args, { cwd: root, stdio: 'ignore' });
        if (result.error || result.status !== 0)
            console.log(`(could not run \`${program} ${args.join(' ')}\` here: run it yourself)`);
    }
}

try {
    main();
} catch (error) {
    console.error(error.message);
    process.exit(1);
}
