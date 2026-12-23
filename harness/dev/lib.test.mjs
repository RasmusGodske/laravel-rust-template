// `ensure_app_key` of lib.sh: a first `dev:start` that stopped half way leaves an `.env` with an empty key, and the next start must make one (or say it could
// not), not go on to a server that stops with a message about something else. Run against a copy of lib.sh in a folder of its own, with a stand-in for cargo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const lib = join(dirname(fileURLToPath(import.meta.url)), 'lib.sh');

/** A project folder with a `.env`, a `harness/dev/lib.sh` and a `cargo` that does what `cargo` is told to (`fake`). */
function project(env, fake) {
    const root = mkdtempSync(join(tmpdir(), 'ensure-app-key-'));
    mkdirSync(join(root, 'harness/dev'), { recursive: true });
    mkdirSync(join(root, 'bin'));
    copyFileSync(lib, join(root, 'harness/dev/lib.sh'));
    writeFileSync(join(root, '.env'), env);
    writeFileSync(join(root, 'bin/cargo'), `#!/usr/bin/env bash\necho "$@" >>"${root}/cargo-calls"\n${fake}\n`);
    chmodSync(join(root, 'bin/cargo'), 0o755);
    return root;
}

function ensure(root) {
    return spawnSync('bash', ['-c', `source "${root}/harness/dev/lib.sh"; ensure_app_key`], {
        env: { ...process.env, PATH: `${root}/bin:${process.env.PATH}` },
        encoding: 'utf8',
    });
}

const calls = (root) => {
    try {
        return readFileSync(join(root, 'cargo-calls'), 'utf8');
    } catch {
        return '';
    }
};

test('a key that is there is left alone', () => {
    const root = project('APP_KEY=base64:abc\n', 'exit 1');
    assert.equal(ensure(root).status, 0);
    assert.equal(calls(root), '');
});

test('an .env with an empty key, left by a first run that stopped half way, gets one', () => {
    const root = project('APP_NAME=App\nAPP_KEY=\n', `sed -i 's|^APP_KEY=.*|APP_KEY=base64:made|' "${'$'}PWD/.env"`);
    const result = ensure(root);
    assert.equal(result.status, 0, result.stderr);
    assert.match(calls(root), /key:generate/);
    assert.match(readFileSync(join(root, '.env'), 'utf8'), /^APP_KEY=base64:made$/m);
});

test('a key:generate that fails stops the start and says why', () => {
    const root = project('APP_KEY=\n', 'exit 1');
    const result = ensure(root);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /key:generate failed/);
});

test('a key:generate that changes nothing is not taken for a key', () => {
    const root = project('APP_KEY=\n', 'exit 0');
    const result = ensure(root);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /still empty/);
});
