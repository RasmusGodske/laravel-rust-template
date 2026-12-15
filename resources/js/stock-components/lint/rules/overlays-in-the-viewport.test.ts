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

import rule from './overlays-in-the-viewport.js';

tester.run('stock/overlays-in-the-viewport', rule, {
    valid: [
        { name: 'a named layer', code: component('', '<div class="absolute z-popover" />'), filename: 'A.vue' },
        {
            name: 'a small z-index where allowed',
            code: component('', '<div class="z-10" />'),
            filename: 'A.vue',
            options: [{ allowSmallZIndex: true }],
        },
        { name: 'fixed as a word inside a name', code: component('', '<div class="prefixed-thing" />'), filename: 'A.vue' },
    ],
    invalid: [
        { name: 'a teleport', code: component('', '<Teleport to="body"><div /></Teleport>'), filename: 'A.vue', errors: [{ messageId: 'teleport' }] },
        { name: 'a Reka portal', code: component("import { PopoverPortal } from 'reka-ui';"), filename: 'A.vue', errors: [{ messageId: 'portal' }] },
        { name: 'position fixed', code: component('', '<div class="fixed inset-0" />'), filename: 'A.vue', errors: [{ messageId: 'fixed' }] },
        { name: 'showModal', code: component('dialog.showModal();'), filename: 'A.vue', errors: [{ messageId: 'topLayer' }] },
        { name: 'the popover attribute', code: component('', '<div popover="manual" />'), filename: 'A.vue', errors: [{ messageId: 'topLayer' }] },
        { name: 'a numeric z-index', code: component('', '<div class="z-[999]" />'), filename: 'A.vue', errors: [{ messageId: 'zIndex' }] },
        {
            name: 'a small z-index when not allowed',
            code: component('', '<div class="z-10" />'),
            filename: 'A.vue',
            errors: [{ messageId: 'zIndex' }],
        },
    ],
});
