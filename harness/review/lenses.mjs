import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { frontmatter, read } from '../lib/files.mjs';

/** A glob as a regular expression: `**` crosses folders, `*` does not, `{a,b}` is a choice. */
export function globToRegExp(glob) {
    let out = '';
    for (let i = 0; i < glob.length; i += 1) {
        const char = glob[i];
        if (char === '*' && glob[i + 1] === '*') {
            out += '.*';
            i += glob[i + 2] === '/' ? 2 : 1;
        } else if (char === '*') out += '[^/]*';
        else if (char === '{') {
            const end = glob.indexOf('}', i);
            out += `(?:${glob
                .slice(i + 1, end)
                .split(',')
                .map((part) => part.replace(/[.+^$()|[\]\\]/g, '\\$&'))
                .join('|')})`;
            i = end;
        } else if ('.+^$()|[]\\'.includes(char)) out += `\\${char}`;
        else out += char;
    }
    return new RegExp(`^${out}$`);
}

/** Every lens of the repository: its name, title, triggers and numbered points, sorted by name. */
export function loadLenses(root) {
    const dir = join(root, 'review/lenses');
    if (!existsSync(dir)) return [];
    return readdirSync(dir)
        .filter((file) => file.endsWith('.md'))
        .sort()
        .map((file) => {
            const text = read(root, `review/lenses/${file}`);
            const data = frontmatter(text) ?? {};
            const section = text.split(/^## Points\s*$/m)[1] ?? '';
            const points = [...section.matchAll(/^\s*(\d+)\.\s+(.+)$/gm)].map((match) => ({
                n: Number(match[1]),
                text: match[2].trim(),
            }));
            return {
                name: file.replace(/\.md$/, ''),
                file: `review/lenses/${file}`,
                title: data.title ?? file,
                triggers: Array.isArray(data.triggers) ? data.triggers : [],
                points,
            };
        });
}
