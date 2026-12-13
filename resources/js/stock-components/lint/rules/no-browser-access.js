/**
 * A component never asks the browser. Everything it would read comes through the `componentEnvironment` prop, so the
 * browser is read in one place (the connected root) and any component can be shown as on any device.
 *
 * Flags, in a component's script and template expressions:
 *  - the globals `window`, `screen`, `navigator`, `location`, `history`, `document`, `matchMedia`, `scrollTo`,
 *    `innerWidth`, `innerHeight`, and window `resize` / `scroll` listeners (scroll the viewport instead);
 *  - the VueUse readers of the window (`useWindowSize`, `useWindowScroll`, `useMediaQuery`, `useBreakpoints`,
 *    `useScroll(window)`, `useNavigatorLanguage`, `usePreferredDark`, `usePreferredReducedMotion`, `useOnline` …);
 *  - the clock and the browser's locale and zone: `new Date()` with no argument, `Date.now()`, `performance.now()`,
 *    `Intl.DateTimeFormat().resolvedOptions()`;
 *  - device guessing: `userAgent`, `maxTouchPoints`, `ontouchstart`, `pointer: coarse`.
 *
 * The connected components, which are where the browser is read, are left out in `eslint.config.js` and in the app.
 */
const GLOBALS = new Set([
    'window',
    'screen',
    'navigator',
    'location',
    'history',
    'document',
    'matchMedia',
    'scrollTo',
    'scrollBy',
    'innerWidth',
    'innerHeight',
    'visualViewport',
]);
const VUEUSE_READERS = new Set([
    'useWindowSize',
    'useWindowScroll',
    'useWindowFocus',
    'useMediaQuery',
    'useBreakpoints',
    'useNavigatorLanguage',
    'usePreferredDark',
    'usePreferredReducedMotion',
    'usePreferredLanguages',
    'useOnline',
    'useMouse',
    'useDevicePixelRatio',
    'useScreenOrientation',
    'useBrowserLocation',
    'useNow',
    'useDateFormat',
    'useTimestamp',
]);
const DEVICE_GUESS = /\b(userAgent|maxTouchPoints|ontouchstart|msMaxTouchPoints)\b|pointer\s*:\s*coarse|hover\s*:\s*none/;

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: { description: 'A component never reads the browser; it reads the componentEnvironment prop' },
        schema: [
            {
                type: 'object',
                properties: { checks: { type: 'array', items: { enum: ['global', 'reader', 'clock', 'device'] } } },
                additionalProperties: false,
            },
        ],
        messages: {
            global: '`{{ name }}` reads the browser. Read it from the `componentEnvironment` prop instead (size, input, theme, clock, locale, location).',
            reader: '`{{ name }}` reads the browser. Read the same from the `componentEnvironment` prop.',
            clock: 'The clock comes from `componentEnvironment.now`, the locale and time zone from `componentEnvironment.locale` and `.timeZone`: never from the browser.',
            device: 'Do not guess the device. `componentEnvironment.input` and `.formFactor` say what it is.',
        },
    },
    create(context) {
        // Which kinds of access it reports: the browser's globals, the VueUse readers of it, the clock and the browser's
        // locale, device guessing. All, unless the config lists some.
        const enabled = new Set(context.options[0]?.checks ?? ['global', 'reader', 'clock', 'device']);
        const report = (kind, descriptor) => {
            if (enabled.has(kind)) context.report(descriptor);
        };
        const scriptVisitor = {
            Identifier(node) {
                const parent = node.parent;
                if (!GLOBALS.has(node.name)) return;
                // A name the template declares (a v-for variable, a slot prop) is not the browser's.
                for (let ancestor = node.parent; ancestor; ancestor = ancestor.parent) {
                    if (ancestor.type === 'VElement' && ancestor.variables?.some(variable => variable.id.name === node.name)) return;
                }
                // A name the file declares itself (a parameter, a local, an import) is not the browser's.
                for (let scope = context.sourceCode.getScope(node); scope; scope = scope.upper) {
                    if ((scope.set.get(node.name)?.defs.length ?? 0) > 0) return;
                }
                // `x.window`, `{ window: 1 }`, a declaration of the same name or an import specifier are not the global.
                if (parent?.type === 'MemberExpression' && parent.property === node && !parent.computed) return;
                if (parent?.type === 'Property' && parent.key === node && !parent.computed && !parent.shorthand) return;
                if (
                    [
                        'VariableDeclarator',
                        'FunctionDeclaration',
                        'ImportSpecifier',
                        'TSTypeReference',
                        'TSQualifiedName',
                        'TSInterfaceDeclaration',
                        'TSPropertySignature',
                    ].includes(parent?.type ?? '') &&
                    (parent.id === node || parent.local === node || parent.key === node)
                )
                    return;
                if (parent?.type === 'TSTypeReference' || parent?.type === 'TSQualifiedName' || parent?.type === 'TSTypeQuery') return;
                report('global', { node, messageId: 'global', data: { name: node.name } });
            },
            CallExpression(node) {
                const callee = node.callee;
                if (callee.type === 'Identifier' && VUEUSE_READERS.has(callee.name)) {
                    report('reader', { node, messageId: 'reader', data: { name: callee.name } });
                }
                if (callee.type === 'MemberExpression' && callee.property.type === 'Identifier') {
                    const object = callee.object.type === 'Identifier' ? callee.object.name : null;
                    if (object === 'Date' && callee.property.name === 'now') report('clock', { node, messageId: 'clock' });
                    if (object === 'performance' && callee.property.name === 'now') report('clock', { node, messageId: 'clock' });
                    if (callee.property.name === 'resolvedOptions') report('clock', { node, messageId: 'clock' });
                }
            },
            NewExpression(node) {
                if (node.callee.type === 'Identifier' && node.callee.name === 'Date' && node.arguments.length === 0) {
                    report('clock', { node, messageId: 'clock' });
                }
            },
            MemberExpression(node) {
                if (node.property.type === 'Identifier' && DEVICE_GUESS.test(node.property.name)) {
                    report('device', { node, messageId: 'device' });
                }
            },
            Literal(node) {
                if (typeof node.value === 'string' && DEVICE_GUESS.test(node.value)) {
                    report('device', { node, messageId: 'device' });
                }
            },
        };

        const parserServices = context.sourceCode.parserServices;
        if (parserServices?.defineTemplateBodyVisitor) {
            return parserServices.defineTemplateBodyVisitor(scriptVisitor, scriptVisitor);
        }

        return scriptVisitor;
    },
};
