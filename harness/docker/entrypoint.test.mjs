import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const script = path.resolve(import.meta.dirname, 'entrypoint.sh');

/** Runs the entrypoint beside a stand-in `./server` that fails `failures` times to migrate, then works; the stand-in's calls are written to `calls`. */
function runEntrypoint(failures, env = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'entrypoint-'));
    const counter = path.join(dir, 'count');
    fs.writeFileSync(counter, '0');
    fs.writeFileSync(
        path.join(dir, 'server'),
        `#!/bin/sh
echo "\${1:-serve}" >> "${dir}/calls"
if [ "$1" = migrate ]; then
  n=$(cat "${counter}"); n=$((n + 1)); echo $n > "${counter}"
  [ "$n" -le ${failures} ] && exit 1
  exit 0
fi
exit 0
`,
        { mode: 0o755 },
    );
    // Output goes to files: the worker and the scheduler loops run on after the entrypoint ends and would hold a pipe open.
    const out = fs.openSync(path.join(dir, 'stdout'), 'w');
    const err = fs.openSync(path.join(dir, 'stderr'), 'w');
    const result = spawnSync('sh', [script], {
        cwd: dir,
        env: { PATH: process.env.PATH, MIGRATE_RETRY_SECONDS: '0', ...env },
        stdio: ['ignore', out, err],
        timeout: 20000,
        detached: true,
    });
    try {
        process.kill(-result.pid, 'SIGKILL');
    } catch {}
    result.stderr = fs.readFileSync(path.join(dir, 'stderr'), 'utf8');
    const calls = fs.existsSync(path.join(dir, 'calls'))
        ? fs.readFileSync(path.join(dir, 'calls'), 'utf8').split('\n')
        : [];
    return { ...result, calls, migrations: Number(fs.readFileSync(counter, 'utf8')) };
}

test('a database that is not ready at first is waited for, with a word about it, and the server then starts', () => {
    const run = runEntrypoint(2);
    assert.equal(run.migrations, 3, 'two failures, then the migration that works');
    assert.match(run.stderr, /database not ready\?\), waiting: try 1 of 30/);
    assert.ok(run.calls.includes('serve'), 'the server starts');
    assert.ok(run.calls.lastIndexOf('migrate') < run.calls.indexOf('serve'), 'and only after the migration worked');
    assert.equal(run.status, 0);
});

test('a database that never answers ends the container after the tries it was given, and says so', () => {
    const run = runEntrypoint(1000, { MIGRATE_TRIES: '3' });
    assert.equal(run.migrations, 3);
    assert.match(run.stderr, /did not succeed in 3 tries: is the database reachable\? giving up/);
    assert.notEqual(run.status, 0);
    assert.ok(
        !run.calls.includes('queue:work') && !run.calls.includes('serve'),
        'no worker and no server start without a database',
    );
});
