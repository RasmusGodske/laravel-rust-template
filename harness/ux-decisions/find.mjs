// `npm run ux-decisions -- <key>`: everything that rests on a UX decision (a key, a question like `form-placement`, or `@phone`), by file and line.
// `npm run ux-decisions:keys`: writes harness/ux-decisions/keys.json, every key there has ever been (so the check can see one lost without being retired).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { walk } from '../lib/files.mjs';
import { KEYS_FILE, decisionsOf, liveKeys, readList } from '../lib/ux-decisions.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const list = readList(root);
const live = liveKeys(list);

if (process.argv.includes('--write-keys')) {
    const known = (() => {
        try {
            return JSON.parse(readFileSync(join(root, KEYS_FILE), 'utf8'));
        } catch {
            return [];
        }
    })();
    const all = [...new Set([...known, ...live, ...list.retiredKeys])].sort();
    writeFileSync(join(root, KEYS_FILE), `${JSON.stringify(all, null, 4)}\n`);
    console.log(`${all.length} keys in ${KEYS_FILE}`);
    process.exit(0);
}

const wanted = process.argv[2];
if (!wanted) {
    console.log(`Say a key (${live.slice(0, 3).join(', ')}, ...), a question (form-placement) or a screen (@phone).`);
    process.exit(1);
}
const matches = (key) =>
    wanted.startsWith('@')
        ? key.endsWith(wanted)
        : key === wanted || key.startsWith(`${wanted}.`) || key.startsWith(`${wanted}@`);

let found = 0;
for (const file of walk(root, 'resources/js').filter((name) => name.endsWith('.vue'))) {
    const text = readFileSync(join(root, file), 'utf8');
    const said = decisionsOf(text);
    if (said?.keys.some(matches)) {
        console.log(`${file}: UX decisions: ${said.keys.filter(matches).join(', ')}`);
        found++;
    }
    text.split('\n').forEach((line, index) => {
        const attribute = /(?<![:\w-])ux-decision="([^"]+)"/.exec(line);
        if (attribute && matches(attribute[1])) {
            console.log(`${file}:${index + 1}: ux-decision="${attribute[1]}"`);
            found++;
        }
    });
}
console.log(found === 0 ? `Nothing rests on ${wanted}.` : `${found} places rest on ${wanted}.`);
