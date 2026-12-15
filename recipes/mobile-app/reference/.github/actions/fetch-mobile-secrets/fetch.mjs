// Reads the app's secrets for one platform from Bitwarden Secrets Manager and exports them to the rest of the job.
// Used by action.yml; the tests run it with a fake `bws` (BWS_BIN) and fake GitHub files.
//
// Never prints a value: the notices name secrets, nothing else. Every value (each line of a multi-line one) is masked
// before it is written to the job's environment.
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const workspace = resolve(process.env.GITHUB_WORKSPACE ?? process.cwd());
const { forPlatform, loadApp, loadCatalogue, secretName, variableName } = await import(
    pathToFileURL(join(workspace, 'mobile/secrets/names.mjs')).href
);

const platform = process.env.MOBILE_PLATFORM;
const variant = process.env.APP_VARIANT || 'production';
const outputFile = process.env.GITHUB_OUTPUT;
const envFile = process.env.GITHUB_ENV;
const temp = process.env.RUNNER_TEMP ?? '/tmp';

const output = (key, value) => outputFile && appendFileSync(outputFile, `${key}=${value}\n`);
const notice = (text) => console.log(`::notice title=Mobile credentials::${text}`);

const app = loadApp(join(workspace, 'mobile/app.json'));
const wanted = forPlatform(loadCatalogue(), platform).map((entry) => ({
    entry,
    name: secretName(app, variant, entry),
}));
if (wanted.length === 0) {
    console.log(`::error::No secret in the catalogue belongs to the platform "${platform}".`);
    process.exit(1);
}

const stop = (missing, why) => {
    output('ready', 'false');
    output('missing', missing.join(' '));
    notice(`credentials missing, so the signing and upload steps are skipped (${why}): ${missing.join(' ')}`);
    console.log(
        'Nothing is broken: the build without signing still ran. See recipes/mobile-app/human-steps.md to set the credentials up.',
    );
    process.exit(0);
};

const requiredNames = wanted.filter(({ entry }) => entry.required).map(({ name }) => name);
if (!process.env.BWS_ACCESS_TOKEN)
    stop(requiredNames, 'the repository secret BITWARDEN_MOBILE_READER_TOKEN is not set');

const bws = process.env.BWS_BIN || 'bws';
const listed = spawnSync(bws, ['secret', 'list', '-o', 'json'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
if (listed.error || listed.status !== 0) {
    // A refused token or an unreachable service is a fault to fix, not a missing credential; the output is the CLI's own message, never a value.
    console.log(
        `::error::Bitwarden refused the read: ${(listed.stderr || listed.error?.message || 'unknown error').toString().split('\n')[0]}`,
    );
    process.exit(1);
}
const values = new Map(JSON.parse(listed.stdout || '[]').map((item) => [item.key, item.value]));

const missing = wanted
    .filter(({ entry, name }) => entry.required && !(values.get(name) ?? '').length)
    .map(({ name }) => name);
if (missing.length > 0) stop(missing, 'the read-only machine account does not have them');

mkdirSync(join(temp, 'mobile-secrets'), { recursive: true });
const exportEnv = (variable, value) => {
    const delimiter = `EOF_${Math.random().toString(36).slice(2)}_${Date.now()}`;
    appendFileSync(envFile, `${variable}<<${delimiter}\n${value}\n${delimiter}\n`);
};
const absent = [];
for (const { entry, name } of wanted) {
    const value = values.get(name);
    if (!value) {
        absent.push(name);
        continue;
    }
    for (const line of value.split(/\r?\n/)) if (line.trim()) console.log(`::add-mask::${line}`);
    exportEnv(variableName(entry), value);
    if (entry.kind === 'file') {
        const path = join(temp, 'mobile-secrets', entry.what);
        writeFileSync(path, value, { mode: 0o600 });
        exportEnv(`${variableName(entry)}_FILE`, path);
    }
}
if (absent.length > 0) notice(`optional secrets not set (the build goes on without them): ${absent.join(' ')}`);
output('ready', 'true');
output('missing', '');
console.log(`Fetched ${wanted.length - absent.length} secret(s) for ${platform}, environment ${variant}.`);
