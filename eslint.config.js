import tsParser from '@typescript-eslint/parser';
import tseslint from 'typescript-eslint';
import vue from 'eslint-plugin-vue';
import vueParser from 'vue-eslint-parser';
import { pureProjectConfig, stockLintConfig } from './resources/js/stock-components/lint/config.js';
import stock from './resources/js/stock-components/lint/plugin.js';
import template from './harness/eslint/plugin.js';

const parserOptions = { parser: tsParser, sourceType: 'module', ecmaVersion: 'latest', extraFileExtensions: ['.vue'] };

export default [
    {
        ignores: [
            'node_modules/**',
            'target/**',
            'public/**',
            'storage/**',
            'bootstrap/**',
            'harness/fixtures/**',
            '**/generated/**',
            '**/*.generated.ts',
        ],
    },
    // The project's own style rules; the stock components are held to theirs by the folder's own config below.
    ...vue.configs['flat/recommended'].map((config) => ({ ...config, ignores: ['resources/js/stock-components/**'] })),
    {
        files: ['**/*.vue'],
        languageOptions: { parser: vueParser, parserOptions },
    },
    {
        files: ['**/*.ts', '**/*.js', '**/*.mjs'],
        languageOptions: { parser: tsParser, parserOptions: { sourceType: 'module', ecmaVersion: 'latest' } },
    },
    {
        plugins: { template },
        linterOptions: { reportUnusedDisableDirectives: 'error' },
        rules: {
            'template/no-request-in-watch': 'error',
            'vue/multi-word-component-names': 'off',
            'vue/html-self-closing': 'off',
            'vue/max-attributes-per-line': 'off',
            'vue/singleline-html-element-content-newline': 'off',
            'vue/html-indent': 'off',
            'vue/html-closing-bracket-newline': 'off',
            // Prettier decides where content breaks.
            'vue/multiline-html-element-content-newline': 'off',
        },
    },
    // The stock components are held to the folder's own rules, with its own exemptions, and a project's pure files to the pure-file rules (no raw controls, no browser access, the environment prop).
    ...stockLintConfig({ stockRoot: 'resources/js/stock-components' }),
    {
        // The code style of the stock components, on their own account: typed, no leftovers.
        files: ['resources/js/stock-components/**/*.{ts,vue}'],
        plugins: { '@typescript-eslint': tseslint.plugin },
        rules: { '@typescript-eslint/no-explicit-any': 'error', 'prefer-const': 'error', 'no-var': 'error' },
    },
    ...pureProjectConfig({ roots: ['resources/js/domain-components'] }),
    {
        // Pages type their props with the type generated from the Rust struct they render.
        // A module's `components/` folder holds what pages share (frames, the root), which are not pages.
        files: [
            'resources/js/domain-components/**/pages/**/*.vue',
            'resources/js/connected-components/modules/**/*.vue',
        ],
        ignores: ['**/components/**'],
        plugins: { template },
        rules: { 'template/page-props-from-generated-types': 'error' },
    },
    {
        // No path is written out: pages link and visit through the generated route helpers. Fixtures and tests describe
        // what the backend sends, and the generated files are the helpers themselves.
        files: ['resources/js/connected-components/**/*.{vue,ts}', 'resources/js/domain-components/**/*.{vue,ts}'],
        ignores: ['**/generated/**', '**/*.fixtures.ts', '**/*.test.ts'],
        plugins: { template },
        rules: { 'template/no-written-out-paths': 'error' },
    },
    {
        // Text is translated and layout follows the reading direction, in every page, component and stock component.
        files: ['resources/js/**/*.{vue,ts}'],
        ignores: ['**/generated/**', '**/*.fixtures.ts', '**/*.test.ts', '**/*.harness.ts', '**/lint/**'],
        plugins: { template },
        rules: { 'template/no-physical-direction': 'error' },
    },
    {
        files: ['resources/js/**/*.vue'],
        ignores: ['**/generated/**'],
        plugins: { template },
        rules: { 'template/no-plain-text': 'error' },
    },
];
