// Where the mobile files are: in a project they are at its root; inside the template's recipe, under reference/.
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

let directory = dirname(fileURLToPath(import.meta.url));
export let ROOT = null;
for (;;) {
    for (const candidate of [directory, join(directory, 'reference')]) {
        if (existsSync(join(candidate, 'mobile/secrets/names.mjs'))) ROOT = candidate;
    }
    if (ROOT || dirname(directory) === directory) break;
    directory = dirname(directory);
}
if (!ROOT) throw new Error('mobile/secrets/names.mjs not found above the tests');
