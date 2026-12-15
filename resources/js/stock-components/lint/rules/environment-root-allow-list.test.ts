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

import rule from './environment-root-allow-list.js';

tester.run('stock/environment-root-allow-list', rule, {
    valid: [
        { name: 'no root', code: component("import { Button } from '@/stock-components/primitives/Button';"), filename: 'A.vue' },
        {
            name: 'a root on the allow-list',
            code: component("import { ComponentEnvironmentRoot } from '@/stock-components/primitives/ComponentEnvironmentRoot';"),
            filename: 'previews/Phone.vue',
            options: [{ allowed: ['previews/'] }],
        },
    ],
    invalid: [
        {
            name: 'a root anywhere else',
            code: component("import { ComponentEnvironmentRoot } from '@/stock-components/primitives/ComponentEnvironmentRoot';"),
            filename: 'pages/A.vue',
            options: [{ allowed: ['previews/'] }],
            errors: [{ messageId: 'root' }],
        },
    ],
});
