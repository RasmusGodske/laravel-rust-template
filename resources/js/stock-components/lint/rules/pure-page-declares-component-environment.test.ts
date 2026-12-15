import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';
import tsParser from '@typescript-eslint/parser';
import vueParser from 'vue-eslint-parser';
import rule from './pure-page-declares-component-environment.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
    languageOptions: { parser: vueParser, parserOptions: { parser: tsParser, sourceType: 'module', ecmaVersion: 'latest' } },
});
const page = (script: string) => `<script setup lang="ts">\n${script}\n</script>\n\n<template>\n    <div />\n</template>\n`;

tester.run('stock/pure-page-declares-component-environment', rule, {
    valid: [
        {
            name: 'a runtime prop',
            code: page('const props = defineProps({ componentEnvironment: { type: Object, required: true } });'),
            filename: 'OrdersIndexPurePage.vue',
        },
        {
            name: 'an inline type',
            code: page('const props = defineProps<{ componentEnvironment: ComponentEnvironment }>();'),
            filename: 'OrdersIndexPurePage.vue',
        },
        {
            name: 'an intersection with the generated view',
            code: page('const props = defineProps<OrdersViewData & { componentEnvironment: ComponentEnvironment }>();'),
            filename: 'OrdersIndexPurePage.vue',
        },
        { name: 'the array form', code: page("const props = defineProps(['title', 'componentEnvironment']);"), filename: 'OrdersIndexPurePage.vue' },
        {
            name: 'an interface of the same file',
            code: page('interface Props { componentEnvironment: ComponentEnvironment }\nconst props = defineProps<Props>();'),
            filename: 'OrdersIndexPurePage.vue',
        },
        {
            name: 'a type alias of the same file, in an intersection',
            code: page('type Props = OrdersViewData & { componentEnvironment: ComponentEnvironment };\nconst props = defineProps<Props>();'),
            filename: 'OrdersIndexPurePage.vue',
        },
        {
            name: 'a file that is not a pure page',
            code: page('const props = defineProps<{ title: string }>();'),
            filename: 'OrdersIndexInertiaPage.vue',
        },
    ],
    invalid: [
        {
            name: 'the name only in a comment',
            code: page('// componentEnvironment comes later\nconst props = defineProps<{ title: string }>();'),
            filename: 'OrdersIndexPurePage.vue',
            errors: [{ messageId: 'missing' }],
        },
        {
            name: 'the name only in a call',
            code: page('const props = defineProps<OrdersViewData>();\nuse({ componentEnvironment: 1 });'),
            filename: 'OrdersIndexPurePage.vue',
            errors: [{ messageId: 'missing' }],
        },
        {
            name: 'an imported type alone',
            code: page("import type { OrdersViewData } from './x';\nconst props = defineProps<OrdersViewData>();"),
            filename: 'OrdersIndexPurePage.vue',
            errors: [{ messageId: 'missing' }],
        },
        {
            name: 'a pure page without it',
            code: page('const props = defineProps<{ title: string }>();'),
            filename: 'OrdersIndexPurePage.vue',
            errors: [{ messageId: 'missing' }],
        },
        { name: 'a pure page without props', code: page('const x = 1;'), filename: 'OrdersIndexPurePage.vue', errors: [{ messageId: 'missing' }] },
    ],
});
