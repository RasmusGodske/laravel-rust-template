// `npm run dev:built` (harness/dev/built.sh): the app opens at a workspace address with no Vite. Run in a folder of its own with stand-ins for `npm`, so only the
// script's own work is looked at: what it writes to `.env`, that it builds the frontend and takes the Vite marker away.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const dev = dirname(fileURLToPath(import.meta.url));

function project(env) {
    const root = mkdtempSync(join(tmpdir(), 'dev-built-'));
    mkdirSync(join(root, 'harness/dev'), { recursive: true });
    mkdirSync(join(root, 'public'));
    mkdirSync(join(root, 'bin'));
    for (const file of ['lib.sh', 'built.sh']) copyFileSync(join(dev, file), join(root, 'harness/dev', file));
    writeFileSync(join(root, '.env'), env);
    writeFileSync(join(root, 'public/hot'), 'http://localhost:5173');
    writeFileSync(join(root, 'bin/npm'), `#!/usr/bin/env bash\necho "$@" >>"${root}/npm-calls"\n`);
    chmodSync(join(root, 'bin/npm'), 0o755);
    return root;
}

const built = (root, ...args) =>
    spawnSync('bash', [join(root, 'harness/dev/built.sh'), ...args], {
        env: { ...process.env, PATH: `${root}/bin:${process.env.PATH}` },
        encoding: 'utf8',
    });

test('it builds the frontend, takes the Vite marker away and trusts the proxy it sits behind', () => {
    const root = project('APP_URL=http://localhost:8000\n');
    const result = built(root, '--app-url', 'https://8000--workspace.example.test/');
    assert.equal(result.status, 0, result.stderr);
    assert.match(readFileSync(join(root, 'npm-calls'), 'utf8'), /run build/);
    assert.equal(existsSync(join(root, 'public/hot')), false, 'public/hot makes the pages ask Vite for their scripts');
    const env = readFileSync(join(root, '.env'), 'utf8');
    assert.match(
        env,
        /^APP_URL=https:\/\/8000--workspace\.example\.test$/m,
        'the address given, without its trailing slash',
    );
    assert.match(env, /^TRUSTED_PROXIES=\*$/m);
});

test('a proxy setting that is there is not overwritten', () => {
    const root = project('TRUSTED_PROXIES=10.0.0.0/8\n');
    assert.equal(built(root).status, 0);
    const env = readFileSync(join(root, '.env'), 'utf8');
    assert.match(env, /^TRUSTED_PROXIES=10\.0\.0\.0\/8$/m);
    assert.doesNotMatch(env, /TRUSTED_PROXIES=\*/);
});

test('an option it does not know stops it', () => {
    const root = project('');
    const result = built(root, '--nonsense');
    assert.equal(result.status, 2);
    assert.match(result.stderr, /unknown option/);
});
