import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';
import tsParser from '@typescript-eslint/parser';
import vueParser from 'vue-eslint-parser';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
    languageOptions: { parser: vueParser, parserOptions: { parser: tsParser, sourceType: 'module', ecmaVersion: 'latest' } },
});
const component = (script: string, template = '<div />') =>
    `<script setup lang="ts">\n${script}\n</script>\n\n<template>\n    ${template}\n</template>\n`;

import rule from './no-screen-sized-css.js';

tester.run('stock/no-screen-sized-css', rule, {
    valid: [
        { name: 'sized by the parent', code: component('', '<div class="h-full w-full min-h-0" />'), filename: 'A.vue' },
        { name: 'a container query unit', code: component('', '<div class="h-[50cqh]" />'), filename: 'A.vue' },
        {
            name: 'a media query on motion',
            code: '<template><div /></template>\n<style>@media (prefers-reduced-motion: reduce) { div { transition: none } }</style>\n',
            filename: 'A.vue',
        },
    ],
    invalid: [
        { name: 'h-screen', code: component('', '<div class="min-h-screen p-4" />'), filename: 'A.vue', errors: [{ messageId: 'screenUtility' }] },
        {
            name: 'a viewport unit in a class',
            code: component('', '<div class="max-h-[90vh]" />'),
            filename: 'A.vue',
            errors: [{ messageId: 'viewportUnit' }],
        },
        { name: 'dvh in a script string', code: component("const c = 'h-[100dvh]';"), filename: 'A.vue', errors: [{ messageId: 'viewportUnit' }] },
        {
            name: 'a size media query',
            code: '<template><div /></template>\n<style>@media (max-width: 600px) { div { display: none } }</style>\n',
            filename: 'A.vue',
            errors: [{ messageId: 'mediaQuery' }],
        },
    ],
});
