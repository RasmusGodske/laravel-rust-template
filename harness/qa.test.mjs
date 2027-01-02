import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** A folder with only the programs `qa.sh` needs before it looks for `cargo`: bash and dirname. */
function pathWithoutCargo() {
    const bin = mkdtempSync(join(tmpdir(), 'qa-no-cargo-'));
    for (const program of ['bash', 'dirname']) {
        const found = spawnSync('sh', ['-c', `command -v ${program}`], { encoding: 'utf8' }).stdout.trim();
        symlinkSync(found, join(bin, program));
    }
    return bin;
}

test('qa without cargo says so once and stops, instead of failing every Rust step', () => {
    const result = spawnSync(join(pathWithoutCargo(), 'bash'), [join(REPO, 'harness/qa.sh')], {
        env: { PATH: pathWithoutCargo() },
        encoding: 'utf8',
    });
    assert.equal(result.status, 2);
    assert.match(result.stderr, /no `cargo` here/);
    assert.doesNotMatch(result.stdout, /→ rust format/, 'no step ran');
});
