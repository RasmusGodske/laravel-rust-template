/**
 * Ready-made flat-config blocks for the stock rules, shipped with the plugin so a project holds its files to the same
 * rules, with the same exemptions, as this repository does.
 *
 *   import { stockLintConfig, pureProjectConfig } from './resources/js/stock-components/lint/config.js';
 *
 *   export default [
 *       // ...the project's own parser setup (vue-eslint-parser with the TypeScript parser) comes first
 *       ...stockLintConfig({ stockRoot: 'resources/js/stock-components' }),
 *       ...pureProjectConfig({ roots: ['resources/js/domain-components'] }),
 *   ];
 *
 * The blocks set rules only; the parser and the Vue and TypeScript base rules are the project's to choose.
 */
import { ENVIRONMENT_ROOT_ALLOWED } from './componentEnvironmentRoots.js';
import stockPlugin from './plugin.js';

const TEST_FILES = ['**/*.test.ts', '**/*.harness.ts'];
const SOURCE = '**/*.{vue,ts,tsx}';

const VUEDRAGGABLE = {
    name: 'vuedraggable',
    message:
        'Use Sortable (@/stock-components/primitives/Sortable) for a list a person reorders by dragging: every reorderable list then drags the same way.',
};

// Purity: a stock component takes props in and emits events out. It knows nothing of the app or the server.
const STOCK_PURITY_PATTERNS = [
    {
        group: ['@/*', '!@/stock-components', '!@/stock-components/**'],
        message: 'stock-components never imports the app (`@/…`) beyond its own tree.',
    },
    { group: ['@/domain-components/*', '@/connected-components/*'], message: 'stock-components sits below the project and never imports it.' },
    {
        group: ['@inertiajs/*'],
        message: 'Stock components take props in and emit events out: no Inertia. Inject what you need (a link component) as a prop.',
    },
    { group: ['axios', 'ziggy-js'], message: 'No requests and no routes in stock-components.' },
];
const PRIMITIVE_NOT_PATTERNS = {
    group: ['@/stock-components/patterns', '@/stock-components/patterns/*'],
    message: 'Primitives must not import patterns (wrong layer direction): compose in a pattern instead.',
};

// What a project's own pure files (domain-components) may not import.
const PURE_PROJECT_PATTERNS = [
    {
        group: ['@inertiajs/*'],
        message: 'A pure file takes props in and emits events out: no Inertia. The connected twin owns requests and navigation.',
    },
    { group: ['axios', 'ziggy-js'], message: 'A pure file makes no request and builds no route: the connected twin does.' },
    { group: ['pinia'], message: 'A pure file reads no store: the connected twin passes what it needs in as props.' },
    { group: ['@/connected-components/*', '@/connected-components'], message: 'A pure file never imports connected code.' },
    {
        group: ['@/stock-components/ui/*', '@/stock-components/ui'],
        message: 'ui/ holds the private parts the stock components are built on: use the component that wraps them.',
    },
    {
        // A component is imported by its folder; its sample data and test harness may be imported by the files that test it.
        regex: '^@/stock-components/(primitives|patterns|shells)/[^/]+/(?!.*\\.(fixtures|harness)$).+',
        message: 'Import a stock component by its folder (`@/stock-components/primitives/Button`), never a file inside it.',
    },
];

/**
 * The rules that make the stock-components tree itself pure and consistent, with the exemptions that are part of what
 * a component is: the page frames and the overlays size themselves to the window on purpose, tests and sample data are not
 * components.
 *
 * @param {{ stockRoot?: string }} [options] `stockRoot`: where the tree sits, relative to the lint's working folder ('' for this repository).
 */
export function stockLintConfig({ stockRoot = '' } = {}) {
    const at = pattern => (stockRoot ? `${stockRoot.replace(/\/$/, '')}/${pattern}` : pattern);
    const all = patterns => patterns.map(at);
    const plugins = { stock: stockPlugin };
    const sampleAndTooling = all([...TEST_FILES, '**/*.fixtures.ts', 'testing/**', 'lint/**', '*.config.*']);
    // The page frames, and the sidebar they are built on, are what the window is for.
    const frames = all(['shells/**', 'ui/sidebar/**']);

    return [
        { name: 'stock/suppressions', files: all(['**/*.{vue,ts,tsx,js,mjs}']), plugins, rules: { 'stock/disable-needs-description': 'error' } },
        {
            name: 'stock/vue',
            files: all(['**/*.vue']),
            plugins,
            rules: { 'stock/pressable-is-not-a-button': 'error', 'stock/no-root-absolute-asset': 'error' },
        },
        {
            name: 'stock/layout-from-own-width',
            files: all([SOURCE]),
            // The popups and the frames size themselves to the window on purpose (a date input's calendar is a popup).
            ignores: all([
                'shells/**',
                'ui/{sidebar,sheet,input}/**',
                'primitives/{Modal,Popover,DropdownMenu,Menu,ContextMenu,Select,Combobox,DateInput,DateTimeInput}/**',
                'patterns/{ConfirmDialog,PickerInput,FilterTrigger}/**',
                ...TEST_FILES,
            ]),
            plugins,
            rules: { 'stock/layout-from-own-width': 'error' },
        },
        {
            name: 'stock/component-environment',
            files: all([SOURCE]),
            ignores: [...sampleAndTooling, ...frames],
            plugins,
            rules: {
                'stock/no-browser-access': 'error',
                'stock/no-screen-sized-css': 'error',
                'stock/environment-root-allow-list': ['error', { allowed: ENVIRONMENT_ROOT_ALLOWED }],
            },
        },
        {
            name: 'stock/overlays-in-the-viewport',
            files: all([SOURCE]),
            // The overlays themselves are the only components that render outside their place, into the viewport.
            ignores: [
                ...sampleAndTooling,
                ...frames,
                ...all([
                    'primitives/Modal/**',
                    'patterns/ConfirmDialog/**',
                    'patterns/ToastRegion/**',
                    'ui/{sheet,popover,tooltip}/**',
                    'primitives/ComponentEnvironmentRoot/**',
                ]),
            ],
            plugins,
            rules: { 'stock/overlays-in-the-viewport': ['error', { allowSmallZIndex: true }] },
        },
        {
            name: 'stock/allowed-imports',
            files: all(['**/*.{vue,ts}']),
            plugins,
            rules: { 'stock/allowed-imports': ['error', { root: stockRoot }] },
        },
        {
            name: 'stock/purity',
            files: all(['**/*.{vue,ts}']),
            rules: { 'no-restricted-imports': ['error', { paths: [VUEDRAGGABLE], patterns: STOCK_PURITY_PATTERNS }] },
        },
        {
            name: 'stock/layers',
            files: all(['primitives/**/*.{vue,ts}']),
            ignores: all([...TEST_FILES, 'primitives/Sortable/**']),
            rules: { 'no-restricted-imports': ['error', { paths: [VUEDRAGGABLE], patterns: [...STOCK_PURITY_PATTERNS, PRIMITIVE_NOT_PATTERNS] }] },
        },
        {
            // Sortable is the one place that imports vuedraggable: it wraps it.
            name: 'stock/sortable',
            files: all(['primitives/Sortable/**/*.{vue,ts}']),
            ignores: all(TEST_FILES),
            rules: { 'no-restricted-imports': ['error', { patterns: [...STOCK_PURITY_PATTERNS, PRIMITIVE_NOT_PATTERNS] }] },
        },
    ];
}

/**
 * The rules for a project's own pure files (its domain components): the same purity as the stock components, and every
 * control drawn with a stock component, never a raw `<button>`, `<input>`, `<select>`, `<textarea>` or `<a href>`.
 *
 * @param {{ roots: string[] }} options `roots`: the folders of the project's pure files, relative to the lint's working folder.
 */
export function pureProjectConfig({ roots }) {
    const under = patterns => roots.flatMap(root => patterns.map(pattern => `${root.replace(/\/$/, '')}/${pattern}`));
    const plugins = { stock: stockPlugin };
    const sampleData = under([...TEST_FILES, '**/*.fixtures.ts']);

    return [
        {
            name: 'stock/pure-project',
            files: under([SOURCE]),
            ignores: sampleData,
            plugins,
            rules: {
                'stock/no-browser-access': 'error',
                'stock/no-screen-sized-css': 'error',
                'stock/layout-from-own-width': 'error',
                'stock/no-request-in-watch': 'error',
                'stock/canonical-controls-only': 'error',
                'stock/pressable-is-not-a-button': 'error',
                'stock/pure-page-declares-component-environment': 'error',
                'stock/no-root-absolute-asset': 'error',
                'no-restricted-imports': ['error', { patterns: PURE_PROJECT_PATTERNS }],
            },
        },
        {
            // Tests and sample data may import what they test, the harness and the fixtures; the purity of imports holds for them too.
            name: 'stock/pure-project-tests',
            files: sampleData,
            plugins,
            rules: {
                'stock/disable-needs-description': 'error',
                'no-restricted-imports': ['error', { patterns: PURE_PROJECT_PATTERNS.slice(0, 4) }],
            },
        },
        {
            name: 'stock/pure-project-suppressions',
            files: under(['**/*.{vue,ts,tsx,js,mjs}']),
            plugins,
            rules: { 'stock/disable-needs-description': 'error' },
        },
    ];
}
