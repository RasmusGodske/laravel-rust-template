/**
 * The proof that the frontend cannot drift from the backend's data.
 *
 * Every type and enum a page gets is generated from the Rust definition. This test changes the Rust, as a developer
 * would, and shows the two lines of defence:
 *
 *   1. `types:verify` fails: the committed generated TypeScript is out of date.
 *   2. After `types:generate`, the type check fails on the frontend that still uses the old shape.
 *
 * It edits the working tree and restores it afterwards, so it is slow (two Rust builds) and runs on its own:
 * `npm run proof:types`, and as its own job in CI. It is not part of `npm run qa`.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const GENERATED = 'resources/js/domain-components/modules';

function run(command, args) {
    const result = spawnSync(command, args, { cwd: ROOT, encoding: 'utf8', env: { ...process.env, CI: '1' } });
    return { status: result.status, output: `${result.stdout}\n${result.stderr}` };
}

/** Changes `edits` ([file, from, to]), runs `body`, and puts every touched file back, whatever happens. */
function withBackendChange(edits, generatedModules, body) {
    const saved = mkdtempSync(join(tmpdir(), 'drift-'));
    const originals = edits.map(([file]) => [file, readFileSync(join(ROOT, file), 'utf8')]);
    generatedModules.forEach((module) =>
        cpSync(join(ROOT, GENERATED, module, 'generated'), join(saved, module), { recursive: true }),
    );
    try {
        for (const [file, from, to] of edits) {
            const text = readFileSync(join(ROOT, file), 'utf8');
            assert.ok(text.includes(from), `${file} no longer contains the line this proof changes: ${from}`);
            writeFileSync(join(ROOT, file), text.replace(from, to));
        }
        body();
    } finally {
        for (const [file, text] of originals) writeFileSync(join(ROOT, file), text);
        generatedModules.forEach((module) => {
            rmSync(join(ROOT, GENERATED, module, 'generated'), { recursive: true, force: true });
            cpSync(join(saved, module), join(ROOT, GENERATED, module, 'generated'), { recursive: true });
        });
        rmSync(saved, { recursive: true, force: true });
    }
}

const CASES = [
    {
        name: 'a field of a struct a page uses (CarRow.model_year becomes year)',
        edits: [
            [
                'src/modules/car/data/car_row.rs',
                '    pub model_year: i32,\n}\n\nimpl CarRow',
                '    pub year: i32,\n}\n\nimpl CarRow',
            ],
            [
                'src/modules/car/data/car_row.rs',
                '            model_year: car.model_year,\n        }\n    }\n}',
                '            year: car.model_year,\n        }\n    }\n}',
            ],
            ['src/modules/car/data/car_form_values.rs', 'car.model_year.to_string()', 'car.year.to_string()'],
        ],
        modules: ['car'],
        frontendFails: 'model_year',
    },
    {
        name: 'a value of an enum a page uses (the authenticator app factor kind is renamed)',
        edits: [
            [
                'src/modules/identity/modules/authentication/modules/factor/data/factor_kind.rs',
                '    Passkey,\n    AuthenticatorCode,\n    EmailCode,\n    EmailLink,\n}',
                '    Passkey,\n    #[serde(rename = "app_code")]\n    AuthenticatorCode,\n    EmailCode,\n    EmailLink,\n}',
            ],
        ],
        modules: ['identity/modules/authentication/modules/factor'],
        frontendFails: 'authenticator_code',
    },
];

describe('the frontend follows the backend data', () => {
    after(() => {
        const state = run('bash', ['harness/typegen/generate.sh', '--check']);
        assert.equal(state.status, 0, `the proof left the generated types out of date:\n${state.output}`);
    });

    it('starts from generated types that are up to date and a frontend that type checks', () => {
        assert.equal(run('bash', ['harness/typegen/generate.sh', '--check']).status, 0);
        assert.equal(run('npx', ['vue-tsc', '--noEmit']).status, 0);
    });

    for (const { name, edits, modules, frontendFails } of CASES) {
        it(`catches ${name}`, () => {
            withBackendChange(edits, modules, () => {
                const stale = run('bash', ['harness/typegen/generate.sh', '--check']);
                assert.notEqual(stale.status, 0, 'types:verify passed although the Rust changed');
                assert.match(stale.output, /out of date/, stale.output);

                const regenerated = run('bash', ['harness/typegen/generate.sh']);
                assert.equal(regenerated.status, 0, regenerated.output);
                const typeCheck = run('npx', ['vue-tsc', '--noEmit']);
                assert.notEqual(typeCheck.status, 0, 'the type check passed although the frontend uses the old shape');
                assert.ok(
                    typeCheck.output.includes(frontendFails),
                    `the type check failed, but not on ${frontendFails}:\n${typeCheck.output}`,
                );
            });
            assert.ok(existsSync(join(ROOT, GENERATED, modules[0], 'generated')));
        });
    }
});
