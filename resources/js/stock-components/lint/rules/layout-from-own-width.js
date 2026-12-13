/**
 * A component picks its layout from its own width, never the window's: container queries (`@container`,
 * `@md:`) in the class strings, a measured width (`ResizeObserver`) where the markup itself changes.
 * Why, and what is exempt: `.claude/rules/techstack/frontend/layout-from-own-width.md`, which cites this check.
 *
 * Flags, in a component or a script:
 *  - a Tailwind viewport breakpoint prefix in a class string (`sm:`, `md:`, `lg:`, `xl:`, `2xl:`, `max-md:` …)
 *  - `matchMedia(...)` on a width (or on something this check cannot read), `useMediaQuery` on a width, `useBreakpoints`
 *  - `innerWidth`, `visualViewport.width`
 * Not flagged: `matchMedia` on a device capability (`pointer`, `hover`, `prefers-reduced-motion`, `orientation`, …),
 * which is queried as such, not by width.
 *
 * The page frame (the shells, AppLayout) and overlays positioned against the screen are left out in
 * `eslint.config.js`; existing breaches are in `eslint-suppressions.json`, which may only shrink.
 */
const VIEWPORT_PREFIX = /(?:^|[\s:"'`])((?:max-|min-)?(?:sm|md|lg|xl|2xl):)[A-Za-z![\-]/;
const WIDTH_QUERY = /width/i;

/** @param {import('estree').Node & { value?: unknown }} node */
function stringOf(node) {
    if (node.type === 'Literal' && typeof node.value === 'string') {
        return node.value;
    }
    if (node.type === 'TemplateLiteral' && node.expressions.length === 0) {
        return node.quasis.map(quasi => quasi.value.cooked ?? '').join('');
    }

    return null;
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: {
            description: "A component picks its layout from its own width (container queries or a measured width), never the window's",
        },
        schema: [],
        messages: {
            viewportPrefix:
                "A viewport breakpoint prefix ({{ found }}) lays the component out by the window's width. Use a container query (@container on the parent, @md: here) so it follows its own width.",
            windowWidthQuery:
                "This reads the window's width. Measure the component's own element (ResizeObserver) or use a container query. Device capabilities (pointer, hover, prefers-reduced-motion) are fine to query.",
        },
    },
    create(context) {
        /** @param {import('estree').Node} node @param {string} text */
        function checkClassText(node, text) {
            const found = text.match(VIEWPORT_PREFIX);
            if (found !== null) {
                context.report({ node, messageId: 'viewportPrefix', data: { found: found[1] } });
            }
        }

        const scriptVisitor = {
            /** @param {import('estree').Node & { value: unknown }} node */
            Literal(node) {
                if (typeof node.value === 'string') {
                    checkClassText(node, node.value);
                }
            },
            TemplateElement(node) {
                checkClassText(node, node.value.cooked ?? '');
            },
            CallExpression(node) {
                const callee = node.callee;
                const name =
                    callee.type === 'Identifier'
                        ? callee.name
                        : callee.type === 'MemberExpression' && callee.property.type === 'Identifier'
                          ? callee.property.name
                          : null;

                if (name === 'useBreakpoints') {
                    context.report({ node, messageId: 'windowWidthQuery' });
                    return;
                }
                if (name === 'matchMedia' || name === 'useMediaQuery') {
                    const query = node.arguments[0] === undefined ? null : stringOf(node.arguments[0]);
                    if (query === null || WIDTH_QUERY.test(query)) {
                        context.report({ node, messageId: 'windowWidthQuery' });
                    }
                }
            },
            /** @param {import('estree').MemberExpression} node */
            MemberExpression(node) {
                if (node.property.type === 'Identifier' && node.property.name === 'innerWidth') {
                    context.report({ node, messageId: 'windowWidthQuery' });
                }
                if (
                    node.property.type === 'Identifier' &&
                    node.property.name === 'width' &&
                    node.object.type === 'MemberExpression' &&
                    node.object.property.type === 'Identifier' &&
                    node.object.property.name === 'visualViewport'
                ) {
                    context.report({ node, messageId: 'windowWidthQuery' });
                }
            },
            Identifier(node) {
                // A bare `innerWidth` (destructured from window) reads the window's width too.
                if (node.name === 'innerWidth' && node.parent?.type !== 'MemberExpression' && node.parent?.type !== 'Property') {
                    context.report({ node, messageId: 'windowWidthQuery' });
                }
            },
        };

        const parserServices = context.sourceCode.parserServices;
        if (parserServices?.defineTemplateBodyVisitor) {
            return parserServices.defineTemplateBodyVisitor(
                {
                    'VAttribute[directive=false] > VLiteral'(node) {
                        checkClassText(node, String(node.value));
                    },
                    Literal: scriptVisitor.Literal,
                    TemplateElement: scriptVisitor.TemplateElement,
                    CallExpression: scriptVisitor.CallExpression,
                    MemberExpression: scriptVisitor.MemberExpression,
                },
                scriptVisitor,
            );
        }

        return scriptVisitor;
    },
};
