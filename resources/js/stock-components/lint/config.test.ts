// @vitest-environment node
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import tsParser from '@typescript-eslint/parser';
import vueParser from 'vue-eslint-parser';
import { pureProjectConfig, stockLintConfig } from './config.js';

// The app's own lint config is what holds the folder: lint from the root of the repository, with paths as the folder sits in it.
const eslint = new ESLint({ cwd: new URL('../../../..', import.meta.url).pathname });
const STOCK = 'resources/js/stock-components/';

async function rulesBroken(filePath: string, code: string): Promise<string[]> {
    const [result] = await eslint.lintText(code, { filePath: STOCK + filePath });
    return result.messages.map(message => message.ruleId ?? 'parse-error');
}

const component = (script: string, template = '<div />') =>
    `<script setup lang="ts">\n${script}\n</script>\n\n<template>\n    ${template}\n</template>\n`;

describe("the repository's own lint config makes a component pure", () => {
    it('accepts a pure component', async () => {
        expect(
            await rulesBroken(
                'primitives/Thing/Thing.vue',
                component("import { computed } from 'vue';\nconst size = computed(() => 1);", '<div :data-size="size" />'),
            ),
        ).toEqual([]);
    });

    it.each([
        ['axios', "import axios from 'axios';\nconsole.info(axios);"],
        ['Inertia', "import { router } from '@inertiajs/vue3';\nconsole.info(router);"],
        ['the app', "import { thing } from '@/domain-components/thing';\nconsole.info(thing);"],
        ['connected components', "import { thing } from '@/connected-components/thing';\nconsole.info(thing);"],
    ])('refuses an import of %s', async (_name, script) => {
        expect(await rulesBroken('primitives/Thing/Thing.vue', component(script))).toContain('no-restricted-imports');
    });

    it('refuses a primitive that imports a pattern', async () => {
        const script = "import { FormField } from '@/stock-components/patterns/FormField';\nconsole.info(FormField);";

        expect(await rulesBroken('primitives/Thing/Thing.vue', component(script))).toContain('no-restricted-imports');
    });

    it('refuses a component that reads the browser', async () => {
        expect(await rulesBroken('primitives/Thing/Thing.vue', component('const width = window.innerWidth;\nconsole.info(width);'))).toContain(
            'stock/no-browser-access',
        );
    });

    it('refuses a component that reads the clock', async () => {
        expect(await rulesBroken('primitives/Thing/Thing.vue', component('const now = new Date();\nconsole.info(now);'))).toContain(
            'stock/no-browser-access',
        );
    });

    it('refuses screen-sized css in a component', async () => {
        expect(await rulesBroken('primitives/Thing/Thing.vue', component('', '<div class="md:flex">x</div>'))).toContain(
            'stock/layout-from-own-width',
        );
    });

    it('refuses a suppression without a reason', async () => {
        const script = ['// eslint-disable-next-line no-console', 'console.log(1);'].join('\n');

        expect(await rulesBroken('primitives/Thing/Thing.vue', component(script))).toContain('stock/disable-needs-description');
    });

    it('refuses any', async () => {
        expect(await rulesBroken('primitives/Thing/Thing.vue', component('const value: any = 1;\nconsole.info(value);'))).toContain(
            '@typescript-eslint/no-explicit-any',
        );
    });
});

const PURE_ROOT = 'resources/js/domain-components';
const parserSetup = [
    {
        files: ['**/*.vue'],
        languageOptions: { parser: vueParser, parserOptions: { parser: tsParser, sourceType: 'module', ecmaVersion: 'latest' } },
    },
    { files: ['**/*.ts'], languageOptions: { parser: tsParser } },
];
const projectLint = new ESLint({
    cwd: new URL('..', import.meta.url).pathname,
    overrideConfigFile: true,
    overrideConfig: [
        ...parserSetup,
        ...stockLintConfig({ stockRoot: 'resources/js/stock-components' }),
        ...pureProjectConfig({ roots: [PURE_ROOT] }),
    ],
});

async function projectRulesBroken(filePath: string, code: string): Promise<string[]> {
    const [result] = await projectLint.lintText(code, { filePath });
    return result.messages.map(message => message.ruleId ?? `parse-error: ${message.message}`);
}

describe("a project's pure files, held to the rules by pureProjectConfig", () => {
    const page = `${PURE_ROOT}/modules/car/pages/CarIndexPage.vue`;

    it('accepts a page drawn with stock components', async () => {
        const script = "import { Button } from '@/stock-components/primitives/Button';";

        expect(await projectRulesBroken(page, component(script, '<Button>Save</Button>'))).toEqual([]);
    });

    it.each([
        ['button', '<button type="button">Save</button>'],
        ['input', '<input v-model="name" />'],
        ['select', '<select><option>A</option></select>'],
        ['textarea', '<textarea />'],
        ['a href', '<a href="/cars">Cars</a>'],
    ])('refuses a raw %s', async (_name, template) => {
        expect(await projectRulesBroken(page, component('', template))).toContain('stock/canonical-controls-only');
    });

    it.each([
        ['Inertia', "import { router } from '@inertiajs/vue3';\nconsole.info(router);"],
        ['axios', "import axios from 'axios';\nconsole.info(axios);"],
        ['a store', "import { defineStore } from 'pinia';\nconsole.info(defineStore);"],
        ['connected code', "import { thing } from '@/connected-components/thing';\nconsole.info(thing);"],
        ['a stock component past its folder', "import Button from '@/stock-components/primitives/Button/Button.vue';\nconsole.info(Button);"],
        ['a private ui part', "import { buttonVariants } from '@/stock-components/ui/button';\nconsole.info(buttonVariants);"],
    ])('refuses an import of %s', async (_name, script) => {
        expect(await projectRulesBroken(page, component(script))).toContain('no-restricted-imports');
    });

    it('refuses browser access, screen-sized css and a request inside a watcher', async () => {
        const script = "import { watch, ref } from 'vue';\nconst width = window.innerWidth;\nconst id = ref(1);\nwatch(id, () => fetch('/x'));";
        const broken = await projectRulesBroken(page, component(script, '<div class="md:flex">{{ width }}</div>'));

        expect(broken).toContain('stock/no-browser-access');
        expect(broken).toContain('stock/layout-from-own-width');
        expect(broken).toContain('stock/no-request-in-watch');
    });

    it('lets a pure page import the fixtures and harness of a component, as its tests do', async () => {
        const script = "import { CAR_FIXTURES } from '@/stock-components/primitives/Button/Button.fixtures';\nconsole.info(CAR_FIXTURES);";

        expect(await projectRulesBroken(`${PURE_ROOT}/modules/car/pages/CarIndexPage.test.ts`, script)).toEqual([]);
    });
});

describe('the installed copy of the stock components, held to the rules by stockLintConfig', () => {
    const installed = (path: string) => `resources/js/stock-components/${path}`;

    it('refuses what the repository refuses', async () => {
        expect(
            await projectRulesBroken(installed('primitives/Thing/Thing.vue'), component('const width = window.innerWidth;\nconsole.info(width);')),
        ).toContain('stock/no-browser-access');
    });

    it('keeps the exemptions: a shell reads the window on purpose, a test is not a component', async () => {
        expect(
            await projectRulesBroken(installed('shells/Frame/Frame.vue'), component('const width = window.innerWidth;\nconsole.info(width);')),
        ).not.toContain('stock/no-browser-access');
        expect(await projectRulesBroken(installed('primitives/Thing/Thing.test.ts'), 'console.info(window.innerWidth);')).not.toContain(
            'stock/no-browser-access',
        );
    });
});
