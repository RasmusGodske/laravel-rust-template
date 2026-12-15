import { ESLint, RuleTester } from 'eslint';
import { describe, expect, it } from 'vitest';
import tsParser from '@typescript-eslint/parser';
import vueParser from 'vue-eslint-parser';
import rule from './no-request-in-watch.js';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
    languageOptions: { parser: vueParser, parserOptions: { parser: tsParser, sourceType: 'module', ecmaVersion: 'latest' } },
});

const script = (body: string) => `<script setup lang="ts">\n${body}\n</script>\n`;

tester.run('stock/no-request-in-watch', rule, {
    valid: [
        { name: 'a request in the handler of an event', code: script('const save = () => router.put(url, data);'), filename: 'Page.vue' },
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
        { name: 'a call that is not a request', code: script('watch(source, () => { list.get(0); form.reset(); });'), filename: 'Page.vue' },
        { name: 'a request after the watcher, outside it', code: script('watch(source, () => {});\naxios.post(url);'), filename: 'Page.vue' },
    ],
    invalid: [
        {
            name: 'a form held in a state object (a nested receiver)',
            code: script('watch(open, () => { state.form.put(url); });'),
            filename: 'Page.vue',
            errors: [{ messageId: 'requestInWatch' }],
        },
        {
            name: 'router in a watch callback',
            code: script('watch(filters, (next) => { router.get(url, next); });'),
            filename: 'Page.vue',
            errors: [{ messageId: 'requestInWatch', data: { watcher: 'watch' } }],
        },
        {
            name: 'axios in watchEffect',
            code: script('watchEffect(async () => { await axios.post(url, { id: id.value }); });'),
            filename: 'Page.vue',
            errors: [{ messageId: 'requestInWatch', data: { watcher: 'watchEffect' } }],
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
        {
            name: 'a request in a function inside the callback (a debounce)',
            code: script('watch(search, () => { debounce(() => router.reload({ only: ["rows"] }), 300); });'),
            filename: 'Page.vue',
            errors: [{ messageId: 'requestInWatch' }],
        },
        {
            name: 'in a TypeScript file',
            code: 'watchPostEffect(() => { router.visit(url); });',
            filename: 'useThing.ts',
            languageOptions: { parser: tsParser },
            errors: [{ messageId: 'requestInWatch' }],
        },
    ],
});

describe('the escape for a watcher that must make a request', () => {
    // The rule tester names the rule itself, so the escape comment is tried with a lint run under the rule's own name.
    const eslint = new ESLint({
        overrideConfigFile: true,
        overrideConfig: [
            {
                files: ['**/*.vue'],
                languageOptions: { parser: vueParser, parserOptions: { parser: tsParser, sourceType: 'module' } },
                plugins: { stock: { rules: { 'no-request-in-watch': rule } } },
                rules: { 'stock/no-request-in-watch': 'error' },
            },
        ],
    });
    const lintIds = async (body: string) =>
        (await eslint.lintText(script(body), { filePath: 'Page.vue' }))[0].messages.map(message => message.ruleId);

    it('is an eslint-disable-next-line with a reason, and only for the line after it', async () => {
        const escaped =
            'watch(source, () => {\n    // eslint-disable-next-line stock/no-request-in-watch -- the search has no event to hang on\n    router.get(url);\n});';

        expect(await lintIds(escaped)).toEqual([]);
        expect(await lintIds(`${escaped}\nwatch(other, () => { router.get(url); });`)).toEqual(['stock/no-request-in-watch']);
    });
});
