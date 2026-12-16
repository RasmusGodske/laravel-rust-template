import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';
import vueParser from 'vue-eslint-parser';
import noRequestInWatch from './no-request-in-watch.js';
import noPhysicalDirection from './no-physical-direction.js';
import noPlainText from './no-plain-text.js';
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

const page = (template: string) =>
    `<script setup lang="ts">\nconst t = (key: string) => key;\n</script>\n<template>\n${template}\n</template>\n`;

tester.run('template/no-plain-text', noPlainText, {
    valid: [
        {
            name: 'text through the translation function',
            code: page(`<p>{{ t('car-index-title') }}</p>`),
            filename: 'Page.vue',
        },
        {
            name: 'a choice between two keys',
            code: page(`<p>{{ open ? t('a-open') : t('a-closed') }}</p>`),
            filename: 'Page.vue',
        },
        { name: 'symbols and numbers are not text', code: page(`<span>×</span><span>12</span>`), filename: 'Page.vue' },
        {
            name: 'a value compared in code is not text',
            code: page(`<p v-if="kind === 'passkey'">{{ name }}</p>`),
            filename: 'Page.vue',
        },
        {
            name: 'a translated attribute',
            code: page(`<input :placeholder="t('car-form-name')" />`),
            filename: 'Page.vue',
        },
    ],
    invalid: [
        {
            name: 'text between tags',
            code: page(`<p>Save the car</p>`),
            filename: 'Page.vue',
            errors: [{ messageId: 'plainText' }],
        },
        {
            name: 'a placeholder',
            code: page(`<input placeholder="Search by name" />`),
            filename: 'Page.vue',
            errors: [{ messageId: 'plainAttribute' }],
        },
        {
            name: 'an aria-label',
            code: page(`<button aria-label="Close"></button>`),
            filename: 'Page.vue',
            errors: [{ messageId: 'plainAttribute' }],
        },
        {
            name: 'a string in a mustache',
            code: page(`<p>{{ open ? 'Open' : 'Closed' }}</p>`),
            filename: 'Page.vue',
            errors: [{ messageId: 'plainText' }, { messageId: 'plainText' }],
        },
        {
            name: 'a template literal in a label',
            code: page('<input :aria-label="`Undo ${name}`" />'),
            filename: 'Page.vue',
            errors: [{ messageId: 'plainAttribute' }],
        },
    ],
});

tester.run('template/no-physical-direction', noPhysicalDirection, {
    valid: [
        {
            name: 'logical classes',
            code: page(`<div class="ms-2 pe-4 text-start rounded-s border-e start-0"></div>`),
            filename: 'Page.vue',
        },
        {
            name: 'centring with a half translate',
            code: page(`<div class="left-1/2 -translate-x-1/2"></div>`),
            filename: 'Page.vue',
        },
        {
            name: 'a class chosen by a physical edge',
            code: page(`<div class="data-[side=left]:left-full"></div>`),
            filename: 'Page.vue',
        },
    ],
    invalid: [
        {
            name: 'margin left',
            code: page(`<div class="mt-2 ml-2"></div>`),
            filename: 'Page.vue',
            errors: [{ messageId: 'physical' }],
        },
        {
            name: 'text-left with a variant',
            code: page(`<div class="md:text-left"></div>`),
            filename: 'Page.vue',
            errors: [{ messageId: 'physical' }],
        },
        {
            name: 'right in a cn() call',
            code: page(`<div :class="cn('absolute right-0 pr-3')"></div>`),
            filename: 'Page.vue',
            errors: [{ messageId: 'physical' }, { messageId: 'physical' }],
        },
    ],
});
