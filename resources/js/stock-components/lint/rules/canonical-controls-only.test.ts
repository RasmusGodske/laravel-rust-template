import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';
import tsParser from '@typescript-eslint/parser';
import vueParser from 'vue-eslint-parser';
import rule from './canonical-controls-only.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
    languageOptions: { parser: vueParser, parserOptions: { parser: tsParser, sourceType: 'module', ecmaVersion: 'latest' } },
});

const component = (template: string, imports = '') => `<script setup lang="ts">\n${imports}\n</script>\n\n<template>\n    ${template}\n</template>\n`;

tester.run('stock/canonical-controls-only', rule, {
    valid: [
        {
            name: 'the canonical components',
            code: component(
                '<div><Button>Save</Button><TextInput /><LinkButton :href="url">Go</LinkButton></div>',
                "import { Button } from '@/stock-components/primitives/Button';",
            ),
            filename: 'resources/js/domain-components/modules/car/Page.vue',
        },
        {
            name: 'a hidden input',
            code: component('<input type="hidden" name="token" :value="token" />'),
            filename: 'resources/js/domain-components/modules/car/Page.vue',
        },
        {
            name: 'a file input',
            code: component('<input type="file" @change="pick" />'),
            filename: 'resources/js/domain-components/modules/car/Page.vue',
        },
        {
            name: 'an anchor with no address is a target, not a control',
            code: component('<a id="top"></a>'),
            filename: 'resources/js/domain-components/modules/car/Page.vue',
        },
        {
            name: 'an input whose type is bound is not guessed at',
            code: component('<input :type="kind" />'),
            filename: 'resources/js/domain-components/modules/car/Page.vue',
        },
        {
            name: 'the design system draws the raw elements it builds the canonicals of',
            code: component('<button type="button"><slot /></button>'),
            filename: 'resources/js/stock-components/primitives/Button/Button.vue',
        },
        {
            name: 'a layout wrapper of the button group',
            code: component('<ButtonGroup />', "import { ButtonGroup } from '@/Components/ui/button-group';"),
            filename: 'resources/js/domain-components/modules/car/Page.vue',
        },
    ],
    invalid: [
        {
            name: 'a raw button',
            code: component('<button type="button" @click="save">Save</button>'),
            filename: 'resources/js/domain-components/modules/car/Page.vue',
            errors: [{ messageId: 'rawElement', data: { element: 'button', canonical: 'Button' } }],
        },
        {
            name: 'a raw select',
            code: component('<select v-model="status"><option>Open</option></select>'),
            filename: 'resources/js/domain-components/modules/car/Page.vue',
            errors: [{ messageId: 'rawElement', data: { element: 'select', canonical: 'Select' } }],
        },
        {
            name: 'a raw textarea',
            code: component('<textarea v-model="note" />'),
            filename: 'resources/js/domain-components/modules/car/Page.vue',
            errors: [{ messageId: 'rawElement', data: { element: 'textarea', canonical: 'Textarea' } }],
        },
        {
            name: 'a raw link with an address',
            code: component('<a href="/app/x">Go</a>'),
            filename: 'resources/js/Components/App/Thing.vue',
            errors: [{ messageId: 'rawElement', data: { element: 'a href', canonical: 'LinkButton' } }],
        },
        {
            name: 'a raw link with a bound address',
            code: component('<a :href="route(\'app.x\')">Go</a>'),
            filename: 'resources/js/Components/App/Thing.vue',
            errors: [{ messageId: 'rawElement', data: { element: 'a href', canonical: 'LinkButton' } }],
        },
        {
            name: 'a raw text input',
            code: component('<input v-model="name" />'),
            filename: 'resources/js/domain-components/modules/car/Page.vue',
            errors: [{ messageId: 'rawElement', data: { element: 'input', canonical: 'TextInput' } }],
        },
        {
            name: 'a raw checkbox, named for what it is',
            code: component('<input type="checkbox" v-model="on" />'),
            filename: 'resources/js/domain-components/modules/car/Page.vue',
            errors: [{ messageId: 'rawElement', data: { element: 'input', canonical: 'Checkbox' } }],
        },
        {
            name: 'a raw number input',
            code: component('<input type="number" v-model="n" />'),
            filename: 'resources/js/domain-components/modules/car/Page.vue',
            errors: [{ messageId: 'rawElement', data: { element: 'input', canonical: 'NumberInput' } }],
        },
    ],
});
