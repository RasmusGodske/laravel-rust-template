// Prints one field of the app's description, for the workflow steps that need it: `node mobile/ci/app-field.mjs androidApplicationId`.
// APP_VARIANT=staging layers mobile/app.staging.json (when the project has one) over mobile/app.json, as the shell's own build does.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const mobile = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = JSON.parse(readFileSync(join(mobile, 'app.json'), 'utf8'));
const staging = join(mobile, 'app.staging.json');
const described =
    process.env.APP_VARIANT === 'staging' && existsSync(staging)
        ? { ...app, ...JSON.parse(readFileSync(staging, 'utf8')) }
        : app;
const field = process.argv[2];
if (!(field in described)) {
    console.error(`mobile/app.json has no field "${field}"`);
    process.exit(1);
}
console.log(described[field]);
