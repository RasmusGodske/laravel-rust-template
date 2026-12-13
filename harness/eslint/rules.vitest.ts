import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';
import vueParser from 'vue-eslint-parser';
import noRequestInWatch from './no-request-in-watch.js';
import noWrittenOutPaths from './no-written-out-paths.js';
import pagePropsFromGeneratedTypes from './page-props-from-generated-types.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
    languageOptions: {
        parser: vueParser,
        parserOptions: { parser: tsParser, sourceType: 'module', ecmaVersion: 'latest' },
    },
});
const script = (body: string) => `<script setup lang="ts">\n${body}\n</script>\n`;

tester.run('template/no-request-in-watch', noRequestInWatch, {
    valid: [
        {
            name: 'a request in the handler of an event',
            code: script('const save = () => router.put(url, data);'),
            filename: 'Page.vue',
        },
        {
            name: 'a watcher that only changes local state',
            code: script('watch(() => props.open, (open) => { visible.value = open; });'),
            filename: 'Page.vue',
        },
        {
            name: 'a request in the watched source is not the callback',
            code: script('watch(() => router.get(url), () => {});'),
            filename: 'Page.vue',
        },
    ],
    invalid: [
        {
            name: 'router in a watch callback',
            code: script('watch(filters, (next) => { router.get(url, next); });'),
            filename: 'Page.vue',
            errors: [{ messageId: 'requestInWatch' }],
        },
        {
            name: 'axios in watchEffect',
            code: script('watchEffect(async () => { await axios.post(url, { id: id.value }); });'),
            filename: 'Page.vue',
            errors: [{ messageId: 'requestInWatch' }],
        },
        {
            name: 'a form submit in a watch callback',
            code: script('watch(open, () => { filterForm.put(url); });'),
            filename: 'Page.vue',
            errors: [{ messageId: 'requestInWatch' }],
        },
        {
            name: 'fetch in a watch callback',
            code: script('watch(id, () => fetch(`/x/${id.value}`));'),
            filename: 'Page.vue',
            errors: [{ messageId: 'requestInWatch' }],
        },
    ],
});

tester.run('template/page-props-from-generated-types', pagePropsFromGeneratedTypes, {
    valid: [
        {
            name: 'the generated type',
            code: script("import type { CarIndex } from '../../generated/pages';\ndefineProps<CarIndex>();"),
            filename: 'Page.vue',
        },
        {
            name: 'the generated type widened with client-only props',
            code: script(
                "import type { CarForm } from '../../generated/pages';\ndefineProps<CarForm & { errors: Record<string, string> }>();",
            ),
            filename: 'Page.vue',
        },
    ],
    invalid: [
        {
            name: 'an intersection without a generated type',
            code: script('defineProps<{ a: string } & { b: string }>();'),
            filename: 'Page.vue',
            errors: [{ messageId: 'notGenerated' }],
        },
        {
            name: 'runtime props',
            code: script('defineProps({ cars: Array });'),
            filename: 'Page.vue',
            errors: [{ messageId: 'runtimeProps' }],
        },
        {
            name: 'a type written in the page',
            code: script('interface Props { cars: string[] }\ndefineProps<Props>();'),
            filename: 'Page.vue',
            errors: [{ messageId: 'notGenerated' }],
        },
        {
            name: 'a type imported from elsewhere',
            code: script("import type { Props } from './types';\ndefineProps<Props>();"),
            filename: 'Page.vue',
            errors: [{ messageId: 'notGenerated' }],
        },
    ],
});

tester.run('template/no-written-out-paths', noWrittenOutPaths, {
    valid: [
        {
            name: 'a generated route helper',
            code: script("import { show } from '@/x/generated/actions/handlers/web';\nrouter.visit(show(id));"),
            filename: 'Page.vue',
        },
        {
            name: 'a lone slash and a string that only has one inside',
            code: script("const parts = name.split('/'); const root = '/'; const range = 'a/b';"),
            filename: 'Page.vue',
        },
        {
            name: 'an import source',
            code: script("import Layout from '/src/Layout.vue';"),
            filename: 'Page.vue',
        },
    ],
    invalid: [
        {
            name: 'a path in a visit',
            code: script("router.visit('/app/cars');"),
            filename: 'Page.vue',
            errors: [{ messageId: 'writtenOutPath' }],
        },
        {
            name: 'a path built in a template literal',
            code: script('const url = `/app/cars/${id}`;'),
            filename: 'Page.vue',
            errors: [{ messageId: 'writtenOutPath' }],
        },
        {
            name: 'a path in a template attribute',
            code: '<template><Link href="/settings/profile">Profile</Link></template>\n',
            filename: 'Page.vue',
            errors: [{ messageId: 'writtenOutPath' }],
        },
        {
            name: 'a path in a bound template attribute',
            code: `<template><Link :href="'/app/cars'">Cars</Link></template>\n`,
            filename: 'Page.vue',
            errors: [{ messageId: 'writtenOutPath' }],
        },
        {
            name: 'a path in a plain script file',
            code: "export const home = '/app';",
            filename: 'links.ts',
            errors: [{ messageId: 'writtenOutPath' }],
        },
    ],
});
