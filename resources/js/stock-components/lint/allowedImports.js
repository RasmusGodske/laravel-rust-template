/**
 * What a stock component may import, in one file. Adding a dependency or a new direction between layers is a change
 * to this file, reviewed as such: it is not something a component can quietly do.
 *
 * Two things are written down:
 *
 * LAYERS: the direction of internal imports. The order, from the top, is shells, patterns, primitives, ui, lib. A layer
 * imports only the layers named under it (`imports`), never one above it; its own layer is always fine. Every import of
 * another component goes through that component's folder (its index.ts), never a file inside it. Tests, sample data and
 * test harnesses may import from any layer.
 *
 * PACKAGES: every npm package a component may import, keyed by name. `reason` says why the package is here. `layers` names
 * the layers whose components may use it; `components` names single components (as `layer/Component`) that may, when no
 * whole layer should. package.json's dependencies and peerDependencies are exactly these keys.
 */

export const LAYERS = {
    shells: { imports: { patterns: true, primitives: true, ui: true, lib: true } },
    patterns: { imports: { primitives: true, ui: true, lib: true } },
    primitives: { imports: { ui: true, lib: true } },
    ui: { imports: { lib: true } },
    lib: { imports: {} },
};

export const PACKAGES = {
    vue: {
        reason: 'The framework every component is written in; the app provides it.',
        layers: { shells: true, patterns: true, primitives: true, ui: true, lib: true },
        components: {},
    },
    '@fluent/bundle': {
        reason: 'Formats the app\'s own text (Fluent messages, with each language\'s plural forms) for the environment\'s translate function.',
        layers: { lib: true },
        components: {},
    },
    '@ui-sdk/vue': {
        reason: 'The headless parts and the component environment the components are built on.',
        layers: { shells: true, patterns: true, primitives: true },
        components: {},
    },
    '@ui-sdk/core': {
        reason: 'Required by @ui-sdk/vue, which components import; no component imports it itself.',
        layers: {},
        components: {},
    },
    'reka-ui': {
        reason: 'Accessible headless parts (dialogs, menus, popovers) the private ui/ parts and a few components wrap.',
        layers: { ui: true },
        components: { 'primitives/Bubble': true, 'primitives/Card': true, 'primitives/Marker': true, 'patterns/Message': true },
    },
    'lucide-vue-next': {
        reason: 'The icon set; every icon in a component comes from it.',
        layers: { shells: true, patterns: true, primitives: true, ui: true },
        components: {},
    },
    '@vueuse/core': {
        reason: 'Composables for the pieces of browser state a component reads through its environment (size, media).',
        layers: { ui: true },
        components: { 'primitives/ComponentEnvironmentRoot': true },
    },
    'class-variance-authority': {
        reason: 'Variants of a style (size, tone) declared once and typed.',
        layers: { ui: true },
        components: { 'primitives/Bubble': true, 'primitives/Marker': true, 'patterns/ChatMessage': true },
    },
    clsx: {
        reason: 'Joins class names; used by the one `cn` helper.',
        layers: { lib: true },
        components: {},
    },
    'tailwind-merge': {
        reason: 'Resolves conflicting utility classes; used by the one `cn` helper.',
        layers: { lib: true },
        components: {},
    },
    '@internationalized/date': {
        reason: 'Calendar dates without time zone surprises, for the date and time inputs.',
        layers: {},
        components: { 'primitives/DateTimeInput': true },
    },
    'lottie-web': {
        reason: 'Plays a Lottie animation.',
        layers: {},
        components: { 'primitives/LottieAnimation': true },
    },
    'markdown-it': {
        reason: 'Renders the markdown a confirmation dialog may carry.',
        layers: {},
        components: { 'patterns/ConfirmDialog': true },
    },
    vuedraggable: {
        reason: 'Drag to reorder, behind the one Sortable component so every list drags the same way.',
        layers: {},
        components: { 'primitives/Sortable': true },
    },
};
