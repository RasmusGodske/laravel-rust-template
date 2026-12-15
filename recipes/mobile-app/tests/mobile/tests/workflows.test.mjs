// The rules of the mobile workflows that cost money or guard the signing keys, pinned so a later edit cannot quietly break them,
// and the credentials action run against a fake `bws`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';
import { ROOT } from './root.mjs';

const workflowsDir = join(ROOT, '.github/workflows');
const workflow = (name) => parse(readFileSync(join(workflowsDir, name), 'utf8'));
const text = (path) => readFileSync(join(ROOT, path), 'utf8');
const android = workflow('mobile-android.yml');
const ios = workflow('mobile-ios.yml');
// `on` is a YAML 1.1 boolean in some parsers; this one keeps the word.
const triggers = (document) => document.on ?? document[true];

test('iOS never runs on a pull request, and a push runs only on main and only when the shell changed', () => {
    const on = triggers(ios);
    assert.equal(on.pull_request, undefined);
    assert.equal(on.pull_request_target, undefined);
    assert.equal(on.schedule, undefined);
    assert.deepEqual(on.push.branches, ['main']);
    assert.ok(on.push.paths?.length > 0, 'a push without a paths filter would run on every change');
    assert.ok(
        on.push.paths.every(
            (path) =>
                path.replace(/^!/, '').startsWith('mobile/') ||
                path.includes('mobile-ios.yml') ||
                path.includes('fetch-mobile-secrets'),
        ),
    );
    assert.ok(on.push.paths.includes('!mobile/android/**'), 'an Android-only change does not start a macOS run');
    assert.ok('workflow_dispatch' in on);
    assert.equal(triggers(ios).push.tags, undefined);
});

test('Android runs only for the shell too, and on main or by hand never for a web change', () => {
    const on = triggers(android);
    assert.ok(on.push.paths.includes('mobile/**') && on.pull_request.paths.includes('mobile/**'));
    assert.deepEqual(on.push.branches, ['main']);
});

test('the macOS job starts only after the Linux credentials job said ready', () => {
    const macJobs = Object.entries(ios.jobs).filter(([, job]) => /macos/.test(String(job['runs-on'])));
    assert.ok(macJobs.length > 0);
    for (const [name, job] of macJobs) {
        assert.ok([].concat(job.needs ?? []).includes('credentials'), `${name} must need credentials`);
        assert.match(String(job.if), /needs\.credentials\.outputs\.ready == 'true'/);
        assert.ok(job['timeout-minutes'] > 0 && job['timeout-minutes'] <= 90);
    }
    assert.match(String(ios.jobs.credentials['runs-on']), /ubuntu/);
    assert.equal(ios.concurrency['cancel-in-progress'], true, 'a newer run cancels an older one');
});

test('an upload never runs on a pull request, and signs only when the credentials are ready', () => {
    const upload = android.jobs.upload;
    assert.match(String(upload.if), /github\.event_name != 'pull_request'/);
    const steps = upload.steps;
    const signing = steps.filter((step) => /android:bundle|upload-play|ANDROID_KEYSTORE/.test(JSON.stringify(step)));
    assert.ok(signing.length >= 2);
    for (const step of signing)
        assert.match(String(step.if), /steps\.credentials\.outputs\.ready == 'true'/, step.name);
    assert.equal(upload.concurrency['cancel-in-progress'], false);
});

test('every job has a timeout, and every action is pinned by digest (GitHub or local only)', () => {
    for (const document of [android, ios]) {
        for (const [name, job] of Object.entries(document.jobs)) {
            assert.ok(job['timeout-minutes'] > 0, `${name} has no timeout`);
            for (const step of job.steps) {
                if (!step.uses) continue;
                if (step.uses.startsWith('./')) continue;
                assert.match(step.uses, /^actions\/[a-z-]+@[0-9a-f]{40}$/, step.uses);
            }
        }
    }
    const action = parse(text('.github/actions/fetch-mobile-secrets/action.yml'));
    assert.ok(
        action.runs.steps.every((step) => !step.uses),
        'the secrets action uses no other action',
    );
});

test('the reader token is the only GitHub secret a mobile workflow reads, and only these workflows mention it', () => {
    for (const name of ['mobile-android.yml', 'mobile-ios.yml']) {
        const used = [...text(`.github/workflows/${name}`).matchAll(/\$\{\{\s*secrets\.([A-Za-z0-9_]+)/g)].map(
            (match) => match[1],
        );
        assert.ok(used.length > 0);
        assert.deepEqual([...new Set(used)], ['BITWARDEN_MOBILE_READER_TOKEN'], name);
    }
    const allowed = new Set(['mobile-android.yml', 'mobile-ios.yml']);
    for (const name of readdirSync(workflowsDir).filter((file) => /\.ya?ml$/.test(file))) {
        if (allowed.has(name)) continue;
        assert.ok(
            !/BITWARDEN_MOBILE_READER_TOKEN|fetch-mobile-secrets/.test(text(`.github/workflows/${name}`)),
            `${name} must not read the mobile token`,
        );
    }
});

test('no value is ever echoed: the workflows only ever write secret names, files and masked values', () => {
    for (const name of ['mobile-android.yml', 'mobile-ios.yml']) {
        const body = text(`.github/workflows/${name}`);
        assert.ok(
            !/echo[^\n]*\$\{?(ANDROID_KEYSTORE_PASSWORD|ANDROID_KEY_PASSWORD|APPLE_CERTIFICATE_PASSWORD|APP_STORE_CONNECT_KEY_P8)\b/.test(
                body,
            ),
        );
        assert.ok(!/set -x|bash -x/.test(body), 'a shell trace would print values');
        assert.ok(!/pull_request_target/.test(body));
    }
});

// ---- the credentials action, run for real against a fake bws

function fakeBws(directory, rows, { fail = false } = {}) {
    const script = join(directory, 'bws');
    writeFileSync(
        script,
        `#!/usr/bin/env node\nif (process.argv[2] === '--version') { console.log('bws'); process.exit(0); }\nif (${fail}) { console.error('Error: invalid access token'); process.exit(1); }\nconsole.log(${JSON.stringify(JSON.stringify(rows))});\n`,
    );
    chmodSync(script, 0o755);
    return script;
}

function fetch({ rows = [], token = 'reader', platform = 'android', variant, fail } = {}) {
    const directory = mkdtempSync(join(tmpdir(), 'fetch-'));
    const workspace = join(directory, 'workspace');
    mkdirSync(join(workspace, 'mobile'), { recursive: true });
    mkdirSync(join(workspace, 'mobile/secrets'), { recursive: true });
    for (const file of ['names.mjs', 'secrets.json'])
        writeFileSync(join(workspace, 'mobile/secrets', file), readFileSync(join(ROOT, 'mobile/secrets', file)));
    writeFileSync(
        join(workspace, 'mobile/app.json'),
        JSON.stringify({ name: 'My App', slug: 'my-app', environment: 'production' }),
    );
    const files = { out: join(directory, 'output'), env: join(directory, 'env') };
    writeFileSync(files.out, '');
    writeFileSync(files.env, '');
    const result = spawnSync('node', [join(ROOT, '.github/actions/fetch-mobile-secrets/fetch.mjs')], {
        encoding: 'utf8',
        env: {
            PATH: process.env.PATH,
            GITHUB_WORKSPACE: workspace,
            GITHUB_OUTPUT: files.out,
            GITHUB_ENV: files.env,
            RUNNER_TEMP: directory,
            BWS_BIN: fakeBws(directory, rows, { fail }),
            BWS_ACCESS_TOKEN: token,
            MOBILE_PLATFORM: platform,
            APP_VARIANT: variant ?? '',
        },
    });
    const read = (path) => readFileSync(path, 'utf8');
    return { ...result, outputs: read(files.out), env: read(files.env), directory };
}

const androidRows = (environment = 'production') =>
    [
        'android-keystore-base64',
        'android-keystore-password',
        'android-key-alias',
        'android-key-password',
        'google-play-service-account-json',
    ].map((what, index) => ({
        key: `my-app-${environment}-${what}`,
        value:
            what === 'google-play-service-account-json'
                ? '{\n  "private_key": "MULTILINE-SECRET"\n}'
                : `value-${index}-SECRET`,
    }));

test('with every required secret the action exports them masked, files as files, and says ready', () => {
    const result = fetch({ rows: androidRows() });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.outputs, /ready=true/);
    assert.match(result.env, /^ANDROID_KEYSTORE_PASSWORD<<(EOF_\w+)\nvalue-1-SECRET\n\1$/m);
    assert.match(
        result.env,
        /GOOGLE_PLAY_SERVICE_ACCOUNT_JSON_FILE<<EOF_\w+\n.*mobile-secrets\/google-play-service-account-json\n/,
    );
    assert.match(result.stdout, /::add-mask::value-1-SECRET/);
    assert.match(result.stdout, /::add-mask::\s+"private_key": "MULTILINE-SECRET"/);
    assert.ok(
        !result.stdout.replace(/::add-mask::.*/g, '').includes('SECRET'),
        'a value is printed only as a mask command',
    );
    assert.equal(
        readFileSync(join(result.directory, 'mobile-secrets/google-play-service-account-json'), 'utf8'),
        androidRows()[4].value,
    );
});

test('without the token it stops cleanly: ready=false, the names that are missing, exit 0, no value', () => {
    const result = fetch({ token: '' });
    assert.equal(result.status, 0);
    assert.match(result.outputs, /ready=false/);
    assert.match(result.outputs, /missing=my-app-production-android-keystore-base64 /);
    assert.match(result.stdout, /::notice title=Mobile credentials::credentials missing/);
    assert.equal(result.env, '');
});

test('a missing required secret stops cleanly and names it; nothing is exported', () => {
    const result = fetch({ rows: androidRows().slice(0, 3) });
    assert.equal(result.status, 0);
    assert.match(result.outputs, /ready=false/);
    assert.match(result.outputs, /my-app-production-android-key-password/);
    assert.ok(!/value-/.test(result.stdout + result.outputs), 'no value of a secret that was found either');
    assert.equal(result.env, '');
});

test('a token Bitwarden refuses fails the job instead of passing silently', () => {
    const result = fetch({ fail: true });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /::error::Bitwarden refused the read/);
});

test('the staging variant reads the staging names only', () => {
    const production = fetch({ rows: androidRows('production'), variant: 'staging' });
    assert.match(production.outputs, /ready=false/, 'production secrets do not satisfy a staging build');
    const staging = fetch({ rows: androidRows('staging'), variant: 'staging' });
    assert.match(staging.outputs, /ready=true/);
});

test('optional secrets that are absent are a notice, not a stop', () => {
    const result = fetch({ rows: androidRows() });
    assert.match(result.stdout, /optional secrets not set.*firebase-android-google-services-json/);
});

// ---- the version of a build

const version = await import(pathToFileURL(join(ROOT, 'mobile/ci/build-version.mjs')).href);

test('a build is YYYY.MM.DD.N of today, and a calendar-version tag builds exactly that version', () => {
    assert.equal(version.versionFor({ now: new Date('2026-12-15T10:00:00Z'), counter: '3' }), '2026.12.15.3');
    assert.equal(version.versionFor({ ref: '2026.12.14.2', refType: 'tag', counter: '9' }), '2026.12.14.2');
    assert.throws(() => version.versionFor({ counter: '0' }), /COUNTER/);
    assert.throws(() => version.versionFor({ counter: '100' }), /COUNTER/);
});

test("the store build number is the template's and rises with every build", () => {
    const root = existsSync(join(ROOT, 'harness/release/version.mjs')) ? ROOT : join(ROOT, '../../..');
    const first = Number(version.buildNumberOf('2026.12.15.3', root));
    assert.equal(first, 26121503);
    assert.ok(Number(version.buildNumberOf('2026.12.15.4', root)) > first);
    assert.ok(
        Number(version.buildNumberOf('2026.12.16.1', root)) > Number(version.buildNumberOf('2026.12.15.99', root)),
    );
});
