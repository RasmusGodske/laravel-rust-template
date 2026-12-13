import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

/** The project's real lint config, run on text that breaks one rule each: every rule fails on its fixture. */
const eslint = new ESLint({ overrideConfigFile: 'eslint.config.js' });
const PAGE = 'resources/js/domain-components/modules/car/pages/CarIndexPurePage/CarIndexPurePage.vue';
const COMPONENT = 'resources/js/domain-components/modules/car/components/Thing/Thing.vue';
const generated =
    "import type { CarIndex } from '../../generated/pages';\nimport type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';\n";
const sfc = (script: string, template = '<div />') =>
    `<script setup lang="ts">\n${script}\n</script>\n<template>${template}</template>\n`;

async function rulesBroken(code: string, filePath: string) {
    const [result] = await eslint.lintText(code, { filePath });
    return (result?.messages ?? []).map((message) => message.ruleId);
}

describe('the lint rules of pure files and pages, each on a fixture that breaks it', () => {
    it('accepts a pure page that declares the environment and types its props with the generated type', async () => {
        const code = sfc(`${generated}defineProps<CarIndex & { componentEnvironment: ComponentEnvironment }>();`);
        expect(await rulesBroken(code, PAGE)).toEqual([]);
    });

    it('refuses a pure page that does not declare the environment prop', async () => {
        const code = sfc(`${generated}defineProps<CarIndex>();`);
        expect(await rulesBroken(code, PAGE)).toContain('stock/pure-page-declares-component-environment');
    });

    it('refuses a page that types its own props', async () => {
        const code = sfc(
            "import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';\ndefineProps<{ cars: string[]; componentEnvironment: ComponentEnvironment }>();",
        );
        expect(await rulesBroken(code, PAGE)).toContain('template/page-props-from-generated-types');
    });

    it('refuses a raw button, input, select and link in a pure file', async () => {
        const raw = sfc('const x = 1;', '<div><button>a</button><input /><select /><a href="/x">b</a></div>');
        const broken = await rulesBroken(raw, COMPONENT);
        expect(broken.filter((rule) => rule === 'stock/canonical-controls-only').length).toBeGreaterThanOrEqual(4);
    });

    it('refuses a pure file that imports Inertia, axios or a store', async () => {
        const code = sfc(
            "import { router } from '@inertiajs/vue3';\nimport axios from 'axios';\nimport { defineStore } from 'pinia';\nconsole.log(router, axios, defineStore);",
        );
        expect(await rulesBroken(code, COMPONENT)).toContain('no-restricted-imports');
    });

    it('refuses browser access in a pure file', async () => {
        const code = sfc('const width = window.innerWidth;\nconst now = new Date();\nconsole.log(width, now);');
        expect(await rulesBroken(code, COMPONENT)).toContain('stock/no-browser-access');
    });

    it('refuses screen-sized CSS in a pure file', async () => {
        const code = sfc('const x = 1;', '<div class="md:flex min-h-screen" />');
        const broken = await rulesBroken(code, COMPONENT);
        expect(
            broken.some((rule) => rule === 'stock/layout-from-own-width' || rule === 'stock/no-screen-sized-css'),
        ).toBe(true);
    });

    it('refuses a request inside a watcher', async () => {
        const code = sfc(
            "import { watch } from 'vue';\nimport { router } from '@inertiajs/vue3';\nwatch(() => 1, () => { router.get('/x'); });",
        );
        const broken = await rulesBroken(code, 'resources/js/connected-components/modules/car/Index.vue');
        expect(broken.some((rule) => rule?.endsWith('no-request-in-watch'))).toBe(true);
    });

    it('refuses an eslint-disable without a reason', async () => {
        const code = sfc('// eslint-disable-next-line no-console\nconsole.log(1);');
        expect(await rulesBroken(code, COMPONENT)).toContain('stock/disable-needs-description');
    });
});

describe("the installed stock components are held to the registry's import allow-list", () => {
    const STOCK_FILE = 'resources/js/stock-components/primitives/Button/Thing.vue';

    it('refuses a stock component that imports a package the allow-list does not name', async () => {
        const code = sfc("import dayjs from 'dayjs';\nconst now = dayjs();");
        expect(await rulesBroken(code, STOCK_FILE)).toContain('stock/allowed-imports');
    });

    it('refuses a stock component that imports a layer above it', async () => {
        const code = sfc("import { Dialog } from '@/stock-components/patterns/Dialog';\nvoid Dialog;");
        expect(await rulesBroken(code, STOCK_FILE)).toContain('stock/allowed-imports');
    });

    it('accepts one that stays inside the allow-list', async () => {
        const code = sfc("import { ref } from 'vue';\nconst a = ref(1);");
        expect(await rulesBroken(code, STOCK_FILE)).not.toContain('stock/allowed-imports');
    });
});
