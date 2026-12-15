import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';
import tsParser from '@typescript-eslint/parser';
import vueParser from 'vue-eslint-parser';
import { resolve } from 'node:path';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
    languageOptions: { parser: vueParser, parserOptions: { parser: tsParser, sourceType: 'module', ecmaVersion: 'latest' } },
});
const component = (script: string) => `<script setup lang="ts">\n${script}\n</script>\n\n<template>\n    <div />\n</template>\n`;
const at = (path: string) => resolve(process.cwd(), path);

import rule from './allowed-imports.js';

tester.run('stock/allowed-imports', rule, {
    valid: [
        { name: 'a package the layer may use', code: component("import { ref } from 'vue';"), filename: at('primitives/Thing/Thing.vue') },
        {
            name: 'a package allowed for the one component',
            code: component("import draggable from 'vuedraggable';"),
            filename: at('primitives/Sortable/Sortable.vue'),
        },
        {
            name: 'a lower layer, through its folder',
            code: component("import { Button } from '@/stock-components/primitives/Button';"),
            filename: at('patterns/Thing/Thing.vue'),
        },
        {
            name: 'a test imports from any layer and any layer package',
            code: "import { Thing } from '@/stock-components/patterns/Thing';\nimport { render } from '@testing-library/vue';",
            filename: at('primitives/Combobox/Combobox.test.ts'),
        },
        {
            name: "a file outside the stock tree is not this rule's",
            code: "import dayjs from 'dayjs';",
            filename: resolve(process.cwd(), '../elsewhere/a.ts'),
        },
        {
            name: 'the tree sits under a root, as in a project',
            code: component("import { ref } from 'vue';"),
            filename: at('resources/js/stock-components/primitives/Thing/Thing.vue'),
            options: [{ root: 'resources/js/stock-components' }],
        },
    ],
    invalid: [
        {
            name: 'a package nobody listed',
            code: component("import dayjs from 'dayjs';"),
            filename: at('primitives/Thing/Thing.vue'),
            errors: [{ message: /imports dayjs, which lint\/allowedImports.js does not allow/ }],
        },
        {
            name: 'a listed package in a layer it is not allowed in',
            code: component("import markdownit from 'markdown-it';"),
            filename: at('primitives/Thing/Thing.vue'),
            errors: [{ message: /imports markdown-it, which lint\/allowedImports.js allows only in patterns\/ConfirmDialog/ }],
        },
        {
            name: 'a package allowed for one component, used by another',
            code: component("import draggable from 'vuedraggable';"),
            filename: at('primitives/Other/Other.vue'),
            errors: [{ message: /vuedraggable, which lint\/allowedImports.js allows only in primitives\/Sortable/ }],
        },
        {
            name: 'a primitive importing a pattern',
            code: component("import { Dialog } from '@/stock-components/patterns/Dialog';"),
            filename: at('primitives/Thing/Thing.vue'),
            errors: [{ message: /layer primitives\) imports .* from the layer patterns: primitives may import only ui, lib/ }],
        },
        {
            name: "a reach past another component's index",
            code: component("import Inner from '@/stock-components/primitives/Button/Inner.vue';"),
            filename: at('patterns/Thing/Thing.vue'),
            errors: [{ message: /past the index of primitives\/Button/ }],
        },
        {
            name: 'a package imported with a dynamic import',
            // Written in two parts so the repository's own import scan does not read this line as an import.
            code: component(`const load = () => ${'import'}('dayjs');`),
            filename: at('primitives/Thing/Thing.vue'),
            errors: [{ message: /imports dayjs/ }],
        },
        {
            name: 'under a project root, the same policy',
            code: component("import dayjs from 'dayjs';"),
            filename: at('resources/js/stock-components/primitives/Thing/Thing.vue'),
            options: [{ root: 'resources/js/stock-components' }],
            errors: [{ message: /imports dayjs/ }],
        },
    ],
});
