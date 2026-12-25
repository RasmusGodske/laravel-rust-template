// `npm run ux-decisions -- <key>` and `npm run ux-decisions:keys`, run on a small project of their own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const LIST = `
export const screens = ['wide', 'phone'] as const;
export const uxDecisions = {
    'form-placement': {
        decides: 'where a form opens', covers: 'forms', doesNotCover: 'search',
        situations: {
            small: { when: 'up to 3 fields', answers: { wide: 'dialog', phone: 'full-screen-dialog' } },
            large: { when: 'more than 3 fields', answers: { wide: 'page', phone: 'page' } },
        },
    },
} as const;
export const retiredKeys: readonly string[] = ['form-placement.old'];
`;

function project() {
    const root = mkdtempSync(join(tmpdir(), 'ux-find-'));
    for (const [from, to] of [
        ['find.mjs', 'harness/ux-decisions/find.mjs'],
        ['../lib/files.mjs', 'harness/lib/files.mjs'],
        ['../lib/ux-decisions.mjs', 'harness/lib/ux-decisions.mjs'],
    ]) {
        mkdirSync(dirname(join(root, to)), { recursive: true });
        copyFileSync(join(here, from), join(root, to));
    }
    writeFileSync(join(root, 'package.json'), '{"type":"module"}');
    symlinkSync(join(here, '../../node_modules'), join(root, 'node_modules'));
    mkdirSync(join(root, 'resources/js/stock-components/ux-decisions'), { recursive: true });
    writeFileSync(join(root, 'resources/js/stock-components/ux-decisions/uxDecisions.ts'), LIST);
    mkdirSync(join(root, 'resources/js/domain-components/a'), { recursive: true });
    writeFileSync(
        join(root, 'resources/js/domain-components/a/APurePage.vue'),
        '<!--\nUX decisions: form-placement.small@phone\n-->\n<template><Dialog ux-decision="form-placement.small" /></template>',
    );
    writeFileSync(
        join(root, 'resources/js/domain-components/a/BPurePage.vue'),
        '<!--\nUX decisions: none needed\n-->\n<template></template>',
    );
    return root;
}

const find = (root, ...args) =>
    spawnSync('node', [join(root, 'harness/ux-decisions/find.mjs'), ...args], { encoding: 'utf8' });

test('a key finds the pages that name it and the components given it, by file and line', () => {
    const out = find(project(), 'form-placement.small').stdout;
    assert.match(out, /APurePage\.vue: UX decisions: form-placement\.small@phone/);
    assert.match(out, /APurePage\.vue:4: ux-decision="form-placement\.small"/);
    assert.doesNotMatch(out, /BPurePage/);
    assert.match(out, /2 places rest on form-placement\.small/);
});

test('a question finds everything under it, a screen finds what is made for it, and a key nothing rests on says so', () => {
    const root = project();
    assert.match(find(root, 'form-placement').stdout, /2 places rest on form-placement/);
    assert.match(find(root, '@phone').stdout, /APurePage\.vue: UX decisions: form-placement\.small@phone/);
    assert.match(find(root, 'form-placement.large').stdout, /Nothing rests on form-placement\.large/);
});

test('writing the keys records the live ones and the retired ones, keeps what was there, and is sorted', () => {
    const root = project();
    mkdirSync(join(root, 'harness/ux-decisions'), { recursive: true });
    writeFileSync(join(root, 'harness/ux-decisions/keys.json'), JSON.stringify(['form-placement.gone']));
    find(root, '--write-keys');
    const keys = JSON.parse(readFileSync(join(root, 'harness/ux-decisions/keys.json'), 'utf8'));
    assert.deepEqual(keys, [
        'form-placement.gone',
        'form-placement.large',
        'form-placement.old',
        'form-placement.small',
    ]);
});
