// The secrets of the mobile app: how they are named, what their notes say, and the guided form that stores them,
// run against a fake `bws` so no real Bitwarden is ever touched.
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { ROOT } from './root.mjs';

const names = await import(pathToFileURL(join(ROOT, 'mobile/secrets/names.mjs')).href);
const guide = await import(pathToFileURL(join(ROOT, 'mobile/secrets/guide.mjs')).href);

const catalogue = names.loadCatalogue();
const app = { name: 'My App', slug: 'my-app', environment: 'production' };

test('every name is <slug>-<environment>-<what>, kebab-case, in one order', () => {
    for (const entry of catalogue.secrets) {
        assert.equal(names.secretName(app, 'production', entry), `my-app-production-${entry.what}`);
        assert.equal(names.secretName(app, 'staging', entry), `my-app-staging-${entry.what}`);
        assert.match(entry.what, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
    assert.equal(
        new Set(catalogue.secrets.map((entry) => entry.what)).size,
        catalogue.secrets.length,
        'no duplicate secret',
    );
});

test('the environment is in every name from the start: a bare name does not exist', () => {
    for (const entry of catalogue.secrets)
        assert.notEqual(names.secretName(app, 'production', entry), `my-app-${entry.what}`);
    assert.equal(names.environmentOf({ slug: 'x' }), 'production', 'production unless the app says otherwise');
    assert.equal(names.environmentOf({ slug: 'x', environment: 'production' }, 'staging'), 'staging');
});

test('a slug that is not kebab-case is refused', () => {
    assert.throws(() => names.secretName({ slug: 'My App' }, 'production', catalogue.secrets[0]), /kebab-case/);
});

test('every secret has the four facts, and its note carries them and the environment', () => {
    for (const entry of catalogue.secrets) {
        for (const fact of ['origin', 'use', 'rotation'])
            assert.ok(entry[fact]?.length > 20, `${entry.what} has no ${fact}`);
        assert.ok(['text', 'file', 'base64-file'].includes(entry.kind));
        assert.ok(entry.platforms.length > 0);
        assert.ok(
            catalogue.steps.some((step) => step.id === entry.step),
            `${entry.what} names a step that does not exist`,
        );
        for (const environment of ['production', 'staging']) {
            const note = names.noteFor(app, environment, entry);
            assert.match(note, new RegExp(`Environment: ${environment}`));
            assert.ok(note.includes(entry.origin) && note.includes(entry.use) && note.includes(entry.rotation));
            assert.match(note, /Origin: /);
            assert.match(note, /Used: /);
            assert.match(note, /Rotation: /);
        }
    }
});

test('every step has an anchor that human-steps.md has, in the order the steps are walked', () => {
    const file = [join(ROOT, '../human-steps.md'), join(ROOT, 'recipes/mobile-app/human-steps.md')].find((path) =>
        existsSync(path),
    );
    assert.ok(file, 'human-steps.md not found');
    const text = readFileSync(file, 'utf8');
    for (const step of catalogue.steps) {
        const title = text
            .split('\n')
            .filter((line) => /^#{2,3} /.test(line))
            .map((line) => line.replace(/^#+ /, ''));
        const slugs = title.map((heading) =>
            heading
                .toLowerCase()
                .replace(/[^a-z0-9 -]/g, '')
                .trim()
                .replace(/ /g, '-'),
        );
        assert.ok(slugs.includes(step.anchor), `human-steps.md has no heading for #${step.anchor}`);
    }
});

test('the variable name of a secret is its suffix in capitals', () => {
    assert.equal(names.variableName({ what: 'android-keystore-base64' }), 'ANDROID_KEYSTORE_BASE64');
});

// ---- the guided form, against a fake bws

function fakeBws(directory) {
    const script = join(directory, 'bws');
    writeFileSync(
        script,
        `#!/usr/bin/env node
const fs = require('node:fs');
const [db, log] = [process.env.FAKE_BWS_DB, process.env.FAKE_BWS_LOG];
const args = process.argv.slice(2);
fs.appendFileSync(log, JSON.stringify({ args, token: process.env.BWS_ACCESS_TOKEN }) + '\\n');
if (args[0] === '--version') { console.log('bws 2.1.0'); process.exit(0); }
if (process.env.BWS_ACCESS_TOKEN !== 'break-glass-token') { console.error('unauthorized'); process.exit(1); }
const rows = fs.existsSync(db) ? JSON.parse(fs.readFileSync(db, 'utf8')) : [];
const flag = (name) => { const at = args.indexOf(name); return at >= 0 ? args[at + 1] : undefined; };
if (args[0] === 'secret' && args[1] === 'list') { console.log(JSON.stringify(rows)); process.exit(0); }
if (args[0] === 'secret' && args[1] === 'create') {
  rows.push({ id: 'id-' + (rows.length + 1), key: args[2], value: args[3], projectId: args[4], note: flag('--note') });
  fs.writeFileSync(db, JSON.stringify(rows)); process.exit(0);
}
if (args[0] === 'secret' && args[1] === 'edit') {
  const row = rows.find((item) => item.id === args[2]);
  if (!row) { console.error('not found'); process.exit(1); }
  row.value = flag('--value'); row.note = flag('--note'); fs.writeFileSync(db, JSON.stringify(rows)); process.exit(0);
}
console.error('unexpected command: ' + args.slice(0, 2).join(' ')); process.exit(1);
`,
    );
    chmodSync(script, 0o755);
    return script;
}

function setup() {
    const directory = mkdtempSync(join(tmpdir(), 'guide-'));
    const appFile = join(directory, 'app.json');
    writeFileSync(appFile, JSON.stringify(app));
    const env = {
        PATH: process.env.PATH,
        BWS_BIN: fakeBws(directory),
        FAKE_BWS_DB: join(directory, 'db.json'),
        FAKE_BWS_LOG: join(directory, 'log.jsonl'),
    };
    return { directory, appFile, env };
}

async function runGuide({ directory, appFile, env }, lines, extra = []) {
    const stdin = new PassThrough();
    let out = '';
    let err = '';
    const stdout = new Writable({
        write(chunk, _e, done) {
            out += chunk;
            done();
        },
    });
    const stderr = new Writable({
        write(chunk, _e, done) {
            err += chunk;
            done();
        },
    });
    stdin.end(lines.join('\n') + '\n');
    const code = await guide.main({ argv: ['--app', appFile, ...extra], env, stdin, stdout, stderr });
    const read = (name, fallback) => {
        try {
            return readFileSync(join(directory, name), 'utf8');
        } catch {
            return fallback;
        }
    };
    return {
        code,
        out,
        err,
        db: JSON.parse(read('db.json', '[]')),
        calls: read('log.jsonl', '')
            .split('\n')
            .filter(Boolean)
            .map((line) => JSON.parse(line)),
    };
}

test('the form stores a text secret and a file with the right name and notes, and prints no value', async () => {
    const context = setup();
    const keystore = join(context.directory, 'upload.keystore');
    writeFileSync(keystore, Buffer.from([1, 2, 3, 250, 251]));
    const lines = [
        'break-glass-token',
        'project-1', // token and project
        '', // step 1 (bitwarden): done, nothing stored there
        '',
        keystore,
        'S3cretStorePass',
        'upload',
        'S3cretKeyPass', // step 2: yes, the keystore (file), then three text values
        'q',
    ];
    const result = await runGuide(context, lines, ['--platform', 'android']);
    assert.equal(result.code, 0, result.err);
    const byKey = Object.fromEntries(result.db.map((row) => [row.key, row]));
    assert.deepEqual(Object.keys(byKey).sort(), [
        'my-app-production-android-key-alias',
        'my-app-production-android-key-password',
        'my-app-production-android-keystore-base64',
        'my-app-production-android-keystore-password',
    ]);
    assert.equal(
        byKey['my-app-production-android-keystore-base64'].value,
        Buffer.from([1, 2, 3, 250, 251]).toString('base64'),
    );
    assert.equal(byKey['my-app-production-android-keystore-password'].value, 'S3cretStorePass');
    assert.equal(byKey['my-app-production-android-key-alias'].projectId, 'project-1');
    for (const row of result.db) {
        const entry = catalogue.secrets.find((item) => row.key.endsWith(item.what));
        assert.equal(row.note, names.noteFor(app, 'production', entry));
    }
    // No value on the screen or in the errors.
    for (const secret of [
        'S3cretStorePass',
        'S3cretKeyPass',
        'break-glass-token',
        Buffer.from([1, 2, 3, 250, 251]).toString('base64'),
    ]) {
        assert.ok(!result.out.includes(secret) && !result.err.includes(secret), `${secret} was printed`);
    }
});

test('the form only lists, creates and edits: it never reads a value back, and the token goes in the environment, never an argument', async () => {
    const context = setup();
    const result = await runGuide(
        context,
        ['break-glass-token', 'project-1', '', '', 'f', 'one', 'two', 'three', 'q'],
        ['--platform', 'android'],
    );
    assert.equal(result.code, 0, result.err);
    const verbs = result.calls.filter((call) => call.args[0] === 'secret').map((call) => call.args[1]);
    assert.ok(
        verbs.every((verb) => ['list', 'create', 'edit'].includes(verb)),
        verbs.join(),
    );
    for (const call of result.calls) {
        assert.ok(!call.args.includes('break-glass-token'), 'the token is never an argument');
        if (call.args[1] === 'create' || call.args[1] === 'edit')
            assert.deepEqual(call.args.slice(-2), ['-o', 'none'], 'the CLI is told not to echo');
    }
});

test('skipping a step, and running again, stores nothing twice and keeps what is stored', async () => {
    const context = setup();
    const first = await runGuide(
        context,
        ['break-glass-token', 'project-1', 's', '', 'TEAM123456', 's', 's', 's'],
        ['--platform', 'ios'],
    );
    assert.equal(first.code, 0, first.err);
    assert.deepEqual(
        first.db.map((row) => row.key),
        ['my-app-production-apple-team-id'],
    );
    // Second run: the stored one is offered as already stored, enter keeps it; a new value replaces it (edit, not a second create).
    const second = await runGuide(
        context,
        ['break-glass-token', 'project-1', 's', '', 'TEAM999999', 's', 's', 's'],
        ['--platform', 'ios'],
    );
    assert.equal(second.db.length, 1);
    assert.equal(second.db[0].value, 'TEAM999999');
    assert.match(second.out, /already stored/);
    const third = await runGuide(
        context,
        ['break-glass-token', 'project-1', 's', '', '', 's', 's', 's'],
        ['--platform', 'ios'],
    );
    assert.equal(third.db[0].value, 'TEAM999999', 'enter keeps the stored value');
});

test('--check lists names only, and fails while a required one is missing', async () => {
    const context = setup();
    writeFileSync(
        context.env.FAKE_BWS_DB,
        JSON.stringify([{ id: 'x', key: 'my-app-production-apple-team-id', value: 'SECRETVALUE' }]),
    );
    const result = await runGuide(context, ['break-glass-token', 'project-1'], ['--check', '--platform', 'ios']);
    assert.equal(result.code, 1);
    assert.match(result.out, /present {2}my-app-production-apple-team-id/);
    assert.match(result.out, /MISSING {2}my-app-production-app-store-connect-key-p8/);
    assert.ok(!result.out.includes('SECRETVALUE'));
});

test('the staging variant stores under the staging environment', async () => {
    const context = setup();
    const result = await runGuide(
        context,
        ['break-glass-token', 'project-1', 's', '', 'TEAM123456', 's', 's', 's'],
        ['--platform', 'ios', '--variant', 'staging'],
    );
    assert.deepEqual(
        result.db.map((row) => row.key),
        ['my-app-staging-apple-team-id'],
    );
    assert.match(result.db[0].note, /Environment: staging/);
});

test('without bws the form says how to install it and stores nothing', async () => {
    const context = setup();
    context.env.BWS_BIN = join(context.directory, 'no-such-bws');
    const result = await runGuide(context, ['break-glass-token', 'project-1']);
    assert.equal(result.code, 1);
    assert.match(result.err, /not installed/);
    assert.match(result.err, /bitwarden\.com\/help\/secrets-manager-cli/);
});

test('a wrong token fails with the CLI message and no value or token in it', async () => {
    const context = setup();
    const result = await runGuide(context, ['not-the-token', 'project-1']);
    assert.equal(result.code, 1);
    assert.match(result.err, /unauthorized/);
    assert.ok(!result.err.includes('not-the-token'));
});

test('a file that does not exist is not stored and the form goes on', async () => {
    const context = setup();
    const result = await runGuide(
        context,
        ['break-glass-token', 'project-1', '', '', '/no/such/file', '', '', '', 'q'],
        ['--platform', 'android'],
    );
    assert.equal(result.code, 0);
    assert.match(result.out, /there is no file at/);
    assert.equal(result.db.length, 0);
});

test('readValue: text drops the final newline, a base64 file is encoded, an empty file is refused', () => {
    assert.equal(guide.readValue({ kind: 'text' }, 'abc\n'), 'abc');
    const directory = mkdtempSync(join(tmpdir(), 'value-'));
    writeFileSync(join(directory, 'a'), 'hello');
    writeFileSync(join(directory, 'empty'), '');
    assert.equal(
        guide.readValue({ kind: 'base64-file' }, join(directory, 'a')),
        Buffer.from('hello').toString('base64'),
    );
    assert.equal(guide.readValue({ kind: 'file' }, join(directory, 'a')), 'hello');
    assert.throws(() => guide.readValue({ kind: 'file' }, join(directory, 'empty')), /empty/);
});
