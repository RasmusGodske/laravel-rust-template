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

import rule from './no-browser-access.js';

tester.run('stock/no-browser-access', rule, {
    valid: [
        {
            name: 'the environment prop',
            code: component(
                'const props = defineProps<{ componentEnvironment: { width: number } }>();\nconst narrow = props.componentEnvironment.width < 400;',
            ),
            filename: 'A.vue',
        },
        { name: 'a Date made from the environment clock', code: component('const day = new Date(env.now);'), filename: 'A.vue' },
        { name: 'a property named like a global', code: component('const x = { window: 1 }.window;'), filename: 'A.vue' },
        {
            name: 'a parameter and a local named like globals',
            code: component('function place(location: string, history = 1) { const screen = location; return screen + history; }'),
            filename: 'A.vue',
        },
        {
            name: 'a v-for variable named like a global',
            code: component('', '<ul><li v-for="location in places" :key="location">{{ location }}</li></ul>'),
            filename: 'A.vue',
        },
        { name: 'a type named like a global', code: component('type L = Location;'), filename: 'A.vue' },
    ],
    invalid: [
        { name: 'window', code: component('const w = window.innerWidth;'), filename: 'A.vue', errors: [{ messageId: 'global' }] },
        {
            name: 'matchMedia',
            code: component("matchMedia('(pointer: coarse)');"),
            filename: 'A.vue',
            errors: [{ messageId: 'global' }, { messageId: 'device' }],
        },
        { name: 'navigator', code: component('const l = navigator.language;'), filename: 'A.vue', errors: [{ messageId: 'global' }] },
        {
            name: 'document in the template',
            code: component('', '<button @click="document.body.focus()" />'),
            filename: 'A.vue',
            errors: [{ messageId: 'global' }],
        },
        {
            name: 'a VueUse window reader',
            code: component("import { useWindowSize } from '@vueuse/core';\nconst { width } = useWindowSize();"),
            filename: 'A.vue',
            errors: [{ messageId: 'reader' }],
        },
        {
            name: 'the clock',
            code: component('const a = new Date();\nconst b = Date.now();'),
            filename: 'A.vue',
            errors: [{ messageId: 'clock' }, { messageId: 'clock' }],
        },
        {
            name: 'the browser zone',
            code: component('const z = Intl.DateTimeFormat().resolvedOptions().timeZone;'),
            filename: 'A.vue',
            errors: [{ messageId: 'clock' }],
        },
        {
            name: 'device guessing',
            code: component('const touch = navigator.maxTouchPoints > 0;'),
            filename: 'A.vue',
            errors: [{ messageId: 'device' }, { messageId: 'global' }],
        },
    ],
});
