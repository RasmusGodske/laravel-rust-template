// npm run rename-sample -- <name> [--plural <plural>] [--da <singular> --da-plural <plural>] [--dry-run]
//
// Renames the sample module (the cars) to the project's own first thing: the module and its folders and files, every type, function, table, route, translation key and
// sentence, in the backend, the frontend, the tests, the seed and the docs. `<name>` is in words (`invoice`, `purchase order`); the plural is guessed in English (say
// `--plural` when it is not regular). The sample's icon (a lucide `Car`) becomes `--icon` (default `Box`). The Danish words for the sample (`bil`, `biler`) are replaced with `--da` and `--da-plural`; without them they are listed for you.
// What it does not know is left alone, and said: the sample's fields (`make`, `model_year`) are yours to change.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { namesFor } from './forms.mjs';
import { renamePath, renameText } from './rename.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'target', 'storage', 'dist', 'build', '.wt', 'generated']);
// Left alone: the history, the harness (its fixtures use the sample as an example), the generic library of components (its demos are not the sample).
const SKIP_PATHS = [
    /^CHANGELOG\.md$/,
    /^harness\/(?!ux-decisions\/)/,
    /^resources\/js\/stock-components\//,
    /\.lock$/,
    /package-lock\.json$/,
];
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|pdf|zip|gz|tgz|jar|keystore|db|sqlite3?)$/i;
const TEXT_KINDS = /\.(md|ftl|txt)$/i;

/** The sample's icon is `Car` from lucide: a file that imports it gets the icon the project chose, whatever the thing is called. */
function protectIcon(text, icon) {
    if (!/from ['"]lucide-vue-next['"]/.test(text)) return text;
    const imports = [...text.matchAll(/import \{([^}]*)\} from ['"]lucide-vue-next['"]/g)].map((match) => match[1]);
    return imports.some((list) => /\bCar\b/.test(list)) ? text.replace(/\bCar\b/g, icon) : text;
}

function parseArguments(argv) {
    const options = { dryRun: false, finish: true, root: ROOT };
    const positional = [];
    for (let at = 0; at < argv.length; at += 1) {
        const argument = argv[at];
        if (argument === '--dry-run') options.dryRun = true;
        else if (argument === '--plural') options.plural = argv[++at];
        else if (argument === '--da') options.da = argv[++at];
        else if (argument === '--da-plural') options.daPlural = argv[++at];
        else if (argument === '--icon') options.icon = argv[++at];
        else if (argument === '--no-finish') options.finish = false;
        else if (argument === '--root') options.root = argv[++at];
        else if (argument.startsWith('--')) throw new Error(`unknown option ${argument}`);
        else positional.push(argument);
    }
    if (positional.length !== 1)
        throw new Error(
            'usage: npm run rename-sample -- <name> [--plural <plural>] [--da <singular> --da-plural <plural>] [--dry-run]',
        );
    options.name = positional[0];
    return options;
}

function* walk(root, directory = root) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
        const full = join(directory, entry.name);
        const path = relative(root, full).split('\\').join('/');
        if (entry.isDirectory()) {
            if (!SKIP_DIRS.has(entry.name)) yield* walk(root, full);
        } else if (!BINARY.test(entry.name) && !SKIP_PATHS.some((skip) => skip.test(path))) yield path;
    }
}

function main() {
    const options = parseArguments(process.argv.slice(2));
    const { root } = options;
    if (!existsSync(join(root, 'src/modules/car'))) {
        console.error('There is no sample module `src/modules/car` here: it has been renamed already (or removed).');
        process.exit(1);
    }
    const names = namesFor(options.name, options.plural);
    if (names.singular.snake === 'car') {
        console.error('That is the sample itself: give the name of your own thing.');
        process.exit(1);
    }
    if (existsSync(join(root, `src/modules/${names.singular.snake}`))) {
        console.error(`src/modules/${names.singular.snake} exists already: pick another name, or merge by hand.`);
        process.exit(1);
    }
    const da = options.da && options.daPlural ? { singular: options.da, plural: options.daPlural } : null;

    const changed = [];
    const renames = [];
    for (const path of walk(root)) {
        const text = protectIcon(readFileSync(join(root, path), 'utf8'), options.icon ?? 'Box');
        const kind = TEXT_KINDS.test(path) ? 'text' : 'code';
        const next = renameText(text, names, { kind, da });
        if (next !== text) {
            changed.push(path);
            if (!options.dryRun) writeFileSync(join(root, path), next);
        }
        if (renamePath(path, names) !== path) renames.push(path);
    }
    // Folders whose name holds the sample (`src/modules/car`, `CarIndexPurePage`): renamed from the deepest, so a path is still true when it is renamed.
    const folders = new Set();
    for (const path of renames) {
        const parts = path.split('/');
        for (let depth = 1; depth < parts.length; depth += 1) folders.add(parts.slice(0, depth).join('/'));
    }
    const moves = [
        ...new Set([...renames, ...[...folders].filter((folder) => renamePath(folder, names) !== folder)]),
    ].sort((a, b) => b.split('/').length - a.split('/').length);
    let moved = 0;
    for (const from of moves) {
        const parts = from.split('/');
        const last = parts.pop();
        const renamedLast = renamePath(last, names);
        if (renamedLast === last) continue;
        if (!options.dryRun) {
            renameSync(join(root, ...parts, last), join(root, ...parts, renamedLast));
        }
        moved += 1;
    }

    if (!options.dryRun && options.finish) finish(root);
    console.log(
        `${options.dryRun ? 'Would rename' : 'Renamed'} the sample to "${names.singular.label}" (${names.plural.label}): ${changed.length} files changed, ${moved} files and folders moved.`,
    );
    const leftovers = da || options.dryRun ? [] : daLines(root);
    if (!da && leftovers.length > 0)
        console.log(
            `\nThe Danish texts still say "bil" (${leftovers.length} lines); run again with --da <singular> --da-plural <plural>, or edit:\n${leftovers.slice(0, 12).join('\n')}`,
        );
    console.log(`
What is left for you:
  1. The sample's fields (make, model_year) are the sample's: change them in the model, the migration, the input, the forms, the tests and the seed.
  2. npm run dev:reset (the database has the old table), then npm run qa. (Formatting, the generated files and the compile-fail messages were made when the tools were here.)
  3. Read the diff for a sentence that reads oddly ("Every ${names.singular.label} in the fleet").`);
}

/** What a rename always needs next, when the tools are here (in the devcontainer they are): formatting, the generated files and the compile-fail messages. */
function finish(root) {
    const steps = [
        ['cargo', ['fmt']],
        ['npx', ['prettier', '--write', 'resources', 'tests', 'docs', 'recipes', 'harness/ux-decisions']],
        ['bash', ['harness/typegen/generate.sh']],
        ['node', ['harness/log-events/generate.mjs']],
    ];
    for (const [program, args] of steps) {
        const result = spawnSync(program, args, { cwd: root, stdio: 'ignore' });
        if (result.error || result.status !== 0)
            console.log(`(could not run \`${program} ${args.join(' ')}\` here: run it yourself)`);
    }
    const trybuild = spawnSync('cargo', ['test', '--test', 'modules', 'compile_fail'], {
        cwd: root,
        stdio: 'ignore',
        env: { ...process.env, TRYBUILD: 'overwrite' },
    });
    if (trybuild.error || trybuild.status !== 0)
        console.log(
            '(could not run the compile-fail cases here: TRYBUILD=overwrite cargo test --test modules compile_fail)',
        );
}

function daLines(root) {
    const lines = [];
    for (const path of walk(root).filter((file) => file.endsWith('da.ftl')))
        readFileSync(join(root, path), 'utf8')
            .split('\n')
            .forEach((line, index) => {
                if (/\b[Bb]il(er|en|erne)?\b/.test(line)) lines.push(`  ${path}:${index + 1}: ${line.trim()}`);
            });
    return lines;
}

main();
