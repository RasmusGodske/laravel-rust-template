// What the secrets are called and what their notes say. One place, so the guided form, the CI action and the tests agree.
//
//   node mobile/secrets/names.mjs --platform android [--variant staging]    the names CI fetches, as JSON lines
//
// A secret's name is `<slug>-<environment>-<what>`, always in that order and always with the environment, from the
// first secret on: a name never gets a `-staging` sibling later. The slug is mobile/app.json's; the environment is
// `production` (or what app.json says) and `staging` when the variant is staging.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function loadCatalogue(path = join(HERE, 'secrets.json')) {
    return JSON.parse(readFileSync(path, 'utf8'));
}

export function loadApp(path = join(HERE, '..', 'app.json')) {
    return JSON.parse(readFileSync(path, 'utf8'));
}

/** The environment a build belongs to: staging for the staging variant, else the app's own (production). */
export function environmentOf(app, variant = 'production') {
    const environment = variant === 'staging' ? 'staging' : (app.environment ?? 'production');
    if (!KEBAB.test(environment)) throw new Error(`the environment "${environment}" is not kebab-case`);
    return environment;
}

export function secretName(app, variant, entry) {
    if (!KEBAB.test(app.slug ?? ''))
        throw new Error(`mobile/app.json: slug "${app.slug}" must be kebab-case (lowercase words with hyphens)`);
    if (!KEBAB.test(entry.what)) throw new Error(`the secret "${entry.what}" is not kebab-case`);
    return `${app.slug}-${environmentOf(app, variant)}-${entry.what}`;
}

/** The name of the environment variable a build step reads the value from: android-keystore-base64 -> ANDROID_KEYSTORE_BASE64. */
export function variableName(entry) {
    return entry.what.toUpperCase().replaceAll('-', '_');
}

/**
 * The note stored with a secret. A person reading it later, without asking anyone, learns what it is, which environment it
 * belongs to, where the value comes from, where it is used and how to rotate it. It never contains a value.
 */
export function noteFor(app, variant, entry) {
    const environment = environmentOf(app, variant);
    return [
        `What: ${entry.what} of the app ${app.name ?? app.slug}, environment ${environment}.`,
        `Environment: ${environment}. This value belongs to the ${environment} app only.`,
        `Origin: ${entry.origin}`,
        `Used: ${entry.use}`,
        `Rotation: ${entry.rotation}`,
        'Written by the guided form (npm run secrets:guide); read by CI through the read-only machine account.',
    ].join('\n');
}

export function forPlatform(catalogue, platform) {
    return catalogue.secrets.filter((entry) => entry.platforms.includes(platform));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const argument = (flag) => {
        const at = process.argv.indexOf(flag);
        return at > 0 ? process.argv[at + 1] : undefined;
    };
    const platform = argument('--platform');
    const variant = argument('--variant') ?? process.env.APP_VARIANT ?? 'production';
    const app = loadApp(argument('--app'));
    const catalogue = loadCatalogue();
    if (!platform) {
        console.error('names: --platform android|ios|server is required');
        process.exit(2);
    }
    for (const entry of forPlatform(catalogue, platform))
        console.log(
            JSON.stringify({
                name: secretName(app, variant, entry),
                variable: variableName(entry),
                kind: entry.kind,
                required: entry.required,
            }),
        );
}
