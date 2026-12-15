import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { modulePaths, moduleDir } from './modules.mjs';

/** The language the other languages are measured against. */
export const SOURCE_LANGUAGE = 'en';
/** The stock components' own texts: a place of their own, which is not a module and prefixes its keys with `stock-`. */
export const STOCK = { path: 'stock', dir: 'resources/js/stock-components', prefix: 'stock' };

/** The message ids of a Fluent file: a line that starts with a name and `=` (terms start with `-`, attributes with a dot). */
export function keysOf(source) {
    const keys = [];
    source.split('\n').forEach((line, index) => {
        const match = /^([A-Za-z][A-Za-z0-9_-]*)\s*=/.exec(line);
        if (match) keys.push({ key: match[1], line: index + 1 });
    });
    return keys;
}

/** The key prefix of a module: its path with the slashes turned to dashes (`identity/user` is `identity-user`). */
export function prefixOf(path) {
    return path.split('/').join('-').replaceAll('_', '-');
}

/** Everything translated in the repository: the modules with a `translations/` folder, and the stock components. */
export function translationPlaces(root) {
    const places = [];
    const add = (path, dir, prefix, folder) => {
        if (!existsSync(join(root, folder))) return;
        const languages = {};
        const names = {};
        for (const file of readdirSync(join(root, folder)).sort()) {
            if (!file.endsWith('.ftl')) continue;
            const language = file.replace(/\.ftl$/, '');
            languages[language] = readFileSync(join(root, folder, file), 'utf8');
            names[language] = `${folder}/${file}`;
        }
        places.push({ path, dir, prefix, folder, languages, files: names });
    };
    for (const path of modulePaths(root)) add(path, moduleDir(path), prefixOf(path), `${moduleDir(path)}/translations`);
    add(STOCK.path, STOCK.dir, STOCK.prefix, `${STOCK.dir}/translations`);
    return places;
}

/** The folder of the generated TypeScript of a place. */
export function generatedDir(place) {
    if (place.path === STOCK.path) return `${STOCK.dir}/lib/generated`;
    return `resources/js/domain-components/modules/${place.path.split('/').join('/modules/')}/generated`;
}

/** `identity/user` is `IdentityUser`. */
export function pascalOfPath(path) {
    return path
        .split(/[/_-]/)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join('');
}
