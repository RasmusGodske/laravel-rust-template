import { spawnSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { filesWith, read } from './files.mjs';

const SCAN_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../syn-scan');
const BINARY = join(SCAN_DIR, 'target/release/syn-scan');
const cache = new Map();

/** Builds the scanner when it is missing or older than its source. A real parser (syn) reads the Rust the checks look at. */
function ensureBuilt() {
    const newest = Math.max(...['src/main.rs', 'Cargo.toml'].map((file) => statSync(join(SCAN_DIR, file)).mtimeMs));
    if (existsSync(BINARY) && statSync(BINARY).mtimeMs >= newest) return;
    const env = { ...process.env, PATH: `${process.env.PATH}:${join(homedir(), '.cargo/bin')}` };
    const built = spawnSync(
        'cargo',
        ['build', '--release', '--locked', '--manifest-path', join(SCAN_DIR, 'Cargo.toml')],
        {
            env,
            encoding: 'utf8',
        },
    );
    if (built.status !== 0) throw new Error(`could not build harness/syn-scan:\n${built.stderr || built.error}`);
}

/**
 * What the parser found in each Rust file of `dirs` under `root`: a map from file to its facts
 * (`fns`, `calls`, `paths`, `uses`, `fields`, `types`, `impls`, `attrs`, `strings`, `concats`, `mods`, `consts`).
 * A file that does not parse has `error` and nothing else.
 */
export function rustFacts(root, dirs) {
    const key = `${root}\0${dirs.join(',')}`;
    if (cache.has(key)) return cache.get(key);
    const files = dirs
        .flatMap((dir) => filesWith(root, dir, ['.rs']))
        .map((path) => ({ path, text: read(root, path) }));
    const facts = new Map();
    if (files.length > 0) {
        ensureBuilt();
        const scan = () =>
            spawnSync(BINARY, { input: JSON.stringify({ files }), encoding: 'utf8', maxBuffer: 1 << 30 });
        let scanned = scan();
        // The binary can be mid-rebuild when another step builds it (the program is busy or missing for a moment): once more.
        if (scanned.status === null) scanned = scan();
        if (scanned.status !== 0)
            throw new Error(
                `syn-scan failed (${scanned.error?.message ?? scanned.signal ?? `exit ${scanned.status}`}):\n${scanned.stderr ?? ''}`,
            );
        for (const [path, found] of Object.entries(JSON.parse(scanned.stdout))) facts.set(path, found);
    }
    cache.set(key, facts);
    return facts;
}

/** A path as written, without spaces or generic arguments: `Json<Car>` is `Json`, `a :: B` is `a::B`. */
export function bare(path) {
    return path.replace(/\s+/g, '').replace(/<.*$/, '').replace(/::$/, '');
}

/** The last name of a path. */
export function lastSegment(path) {
    return bare(path).split('::').at(-1) ?? '';
}

/** A file that does not parse is a finding of its own: nothing else can be said about it. */
export function parseProblems(facts) {
    return [...facts]
        .filter(([, found]) => found.error)
        .map(([file, found]) => ({ file, line: 1, message: `does not parse: ${found.error}` }));
}
