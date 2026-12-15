import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';
import tsParser from '@typescript-eslint/parser';
import vueParser from 'vue-eslint-parser';
import rule from './no-root-absolute-asset.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
    languageOptions: { parser: vueParser, parserOptions: { parser: tsParser, sourceType: 'module', ecmaVersion: 'latest' } },
});

const component = (script: string, template: string) =>
    `<script setup lang="ts">\n${script}\n</script>\n\n<template>\n    ${template}\n</template>\n`;

tester.run('stock/no-root-absolute-asset', rule, {
    valid: [
        { name: 'an imported picture', code: component("import logo from './logo.svg';", '<img :src="logo" alt="Logo" />'), filename: 'A.vue' },
        { name: 'a picture of another origin', code: component('', '<img src="https://example.com/logo.svg" alt="Logo" />'), filename: 'A.vue' },
        { name: 'a protocol-relative address', code: component('', '<img src="//cdn.example.com/logo.svg" alt="Logo" />'), filename: 'A.vue' },
        { name: 'a link to a page is not an asset', code: component('', '<a href="/customers">Customers</a>'), filename: 'A.vue' },
        { name: 'a data address', code: component('', '<img src="data:image/svg+xml;base64,AAAA" alt="" />'), filename: 'A.vue' },
        { name: 'an ordinary string in a script', code: component("const path = '/customers/12';", '<p />'), filename: 'A.vue' },
    ],
    invalid: [
        {
            name: 'a root-absolute src',
            code: component('', '<img src="/img/logo-white.svg" alt="Logo" />'),
            filename: 'A.vue',
            errors: [{ messageId: 'rootAddress' }],
        },
        {
            name: 'a root-absolute poster',
            code: component('', '<video poster="/images/p.png" />'),
            filename: 'A.vue',
            errors: [{ messageId: 'rootAddress' }],
        },
        {
            name: 'an asset folder in a script',
            code: component("const logo = '/img/logo.svg';", '<p />'),
            filename: 'A.vue',
            errors: [{ messageId: 'rootAddress' }],
        },
    ],
});
