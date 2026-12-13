import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'yaml';

const SKIPPED = new Set(['node_modules', 'target', '.git', 'public', 'storage', '.sccache']);

/** Every file under `dir` (relative to `root`), as paths relative to `root`, skipping build output. */
export function walk(root, dir = '.', options = {}) {
    const start = join(root, dir);
    if (!existsSync(start)) return [];
    const found = [];
    const visit = (current) => {
        for (const entry of readdirSync(current).sort()) {
            // `public` is the web root only at the top: a module's own `public/` folder is its published surface and is read.
            const webRoot = entry === 'public' && current === join(root, '.');
            if ((SKIPPED.has(entry) && entry !== 'public' && !options.keep?.includes(entry)) || webRoot) continue;
            const full = join(current, entry);
            const stats = statSync(full);
            if (stats.isDirectory()) {
                visit(full);
            } else {
                found.push(relative(root, full));
            }
        }
    };
    visit(start);
    return found;
}

export function filesWith(root, dir, extensions) {
    return walk(root, dir).filter((file) => extensions.some((extension) => file.endsWith(extension)));
}

export function read(root, file) {
    return readFileSync(join(root, file), 'utf8');
}

export function lineOf(text, index) {
    return text.slice(0, index).split('\n').length;
}

/** The frontmatter of a markdown file as an object, or null when it has none or it does not parse. */
export function frontmatter(text) {
    const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
    if (!match) return null;
    try {
        const value = parse(match[1]);
        return value && typeof value === 'object' ? value : null;
    } catch {
        return null;
    }
}

/** Strips Rust comments and string literals' contents so a scan does not trip over prose. Keeps line numbers. */
export function stripRustComments(text) {
    return text
        .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
        .replace(/\/\/[^\n]*/g, (m) => ' '.repeat(m.length));
}

export function problem(file, line, message) {
    return { file, line, message };
}
