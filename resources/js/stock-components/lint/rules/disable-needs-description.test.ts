import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';
import tsParser from '@typescript-eslint/parser';
import vueParser from 'vue-eslint-parser';
import rule from './disable-needs-description.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
    languageOptions: { parser: vueParser, parserOptions: { parser: tsParser, sourceType: 'module', ecmaVersion: 'latest' } },
});

const script = (body: string) => `<script setup lang="ts">\n${body}\n</script>\n`;
const missing = [{ messageId: 'missingDescription' }];

tester.run('stock/disable-needs-description', rule, {
    valid: [
        {
            name: 'a next-line disable with a reason',
            code: script('// eslint-disable-next-line no-console -- the one place that logs by design\nconsole.log(1);'),
            filename: 'A.vue',
        },
        {
            name: 'a block disable with a reason',
            code: script("/* eslint-disable no-console -- the form edits its parent's object on purpose */"),
            filename: 'A.vue',
        },
        {
            name: 'a template disable with a reason',
            code: '<!-- eslint-disable-next-line no-console -- the row opens on click; the link inside is the keyboard path -->\n<template><div /></template>\n',
            filename: 'A.vue',
        },
        { name: 'a comment that only mentions eslint', code: script('// see the eslint config\nconst a = 1;'), filename: 'A.vue' },
        { name: 'an enable needs no reason', code: script('/* eslint-enable */'), filename: 'A.vue' },
        {
            name: 'in a TypeScript file',
            code: '// eslint-disable-next-line no-console -- reason\nconsole.log(1);',
            filename: 'a.ts',
            languageOptions: { parser: tsParser },
        },
    ],
    invalid: [
        {
            name: 'a next-line disable without a reason',
            code: script('// eslint-disable-next-line no-console\nconsole.log(1);'),
            filename: 'A.vue',
            errors: missing,
        },
        { name: 'a block disable without a reason', code: script('/* eslint-disable no-console */'), filename: 'A.vue', errors: missing },
        {
            name: 'a template disable without a reason',
            code: '<template>\n  <!-- eslint-disable-next-line no-console -->\n  <div />\n</template>\n',
            filename: 'A.vue',
            errors: missing,
        },
        {
            name: 'a line disable of one rule without a reason',
            code: 'console.log(1); // eslint-disable-line no-console\n',
            filename: 'a.ts',
            languageOptions: { parser: tsParser },
            errors: missing,
        },
    ],
});
