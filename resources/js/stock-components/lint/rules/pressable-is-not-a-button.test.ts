import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';
import tsParser from '@typescript-eslint/parser';
import vueParser from 'vue-eslint-parser';
import rule from './pressable-is-not-a-button.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
    languageOptions: { parser: vueParser, parserOptions: { parser: tsParser, sourceType: 'module', ecmaVersion: 'latest' } },
});

const IMPORT = "import { Pressable } from '@/stock-components/primitives/Pressable';";
const component = (template: string, imports = IMPORT) =>
    `<script setup lang="ts">\n${imports}\n</script>\n\n<template>\n    ${template}\n</template>\n`;

tester.run('stock/pressable-is-not-a-button', rule, {
    valid: [
        {
            name: 'a row with its own look',
            code: component(
                '<Pressable agent="off" class="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-muted">Row</Pressable>',
            ),
            filename: 'Page.vue',
        },
        {
            name: 'a round handle',
            code: component('<Pressable agent="off" class="inline-flex size-9 rounded-full bg-white shadow">x</Pressable>'),
            filename: 'Page.vue',
        },
        {
            name: 'a bound class with literal strings that are fine',
            code: component('<Pressable agent="off" :class="[\'flex px-3\', isOpen && \'bg-muted\']">Row</Pressable>'),
            filename: 'Page.vue',
        },
        {
            name: 'a bound class that is only computed',
            code: component('<Pressable agent="off" :class="rowClasses">Row</Pressable>'),
            filename: 'Page.vue',
        },
        { name: "a native button is not this rule's business", code: component('<button type="button">Row</button>'), filename: 'Page.vue' },
        {
            name: 'a Pressable that is not the stock one',
            code: component('<Pressable>Row</Pressable>', "import { Pressable } from './Pressable.vue';"),
            filename: 'Page.vue',
        },
        {
            name: 'a plain bg-muted hover is not a fill',
            code: component('<Pressable agent="off" class="px-4 py-2 hover:bg-secondary">Row</Pressable>'),
            filename: 'Page.vue',
        },
    ],
    invalid: [
        {
            name: 'no class at all',
            code: component('<Pressable agent="off">Save</Pressable>'),
            filename: 'Page.vue',
            errors: [{ messageId: 'noClass' }],
        },
        {
            name: 'the brand fill',
            code: component('<Pressable agent="off" class="bg-brand-gradient text-white rounded-md px-3">Save</Pressable>'),
            filename: 'Page.vue',
            errors: [{ messageId: 'looksLikeButton' }],
        },
        {
            name: 'the destructive fill',
            code: component('<Pressable agent="off" class="bg-destructive text-white">Delete</Pressable>'),
            filename: 'Page.vue',
            errors: [{ messageId: 'looksLikeButton' }],
        },
        {
            name: 'the secondary fill in a bound class',
            code: component('<Pressable agent="off" :class="[\'rounded\', \'bg-secondary\']">Cancel</Pressable>'),
            filename: 'Page.vue',
            errors: [{ messageId: 'looksLikeButton' }],
        },
        {
            name: 'the outline recipe',
            code: component('<Pressable agent="off" class="inline-flex border bg-background shadow-xs px-3">Open</Pressable>'),
            filename: 'Page.vue',
            errors: [{ messageId: 'looksLikeButton' }],
        },
        {
            name: 'the default Button size',
            code: component('<Pressable agent="off" class="inline-flex h-9 px-4 py-2 text-sm">Open</Pressable>'),
            filename: 'Page.vue',
            errors: [{ messageId: 'looksLikeButton' }],
        },
    ],
});
