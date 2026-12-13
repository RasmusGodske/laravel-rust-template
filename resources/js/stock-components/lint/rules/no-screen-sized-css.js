import { visitScriptAndTemplate } from './visit.js';

/**
 * A component's CSS never depends on the screen: it depends on the component's own box, which is the viewport's when it
 * is the page. A preview of the component on a phone inside a desktop window must lay out as on a phone.
 *
 * Flags, in class strings, style text and a component's `<style>` block:
 *  - `h-screen`, `min-h-screen`, `max-h-screen`, `w-screen` and friends, and the viewport units `vw`, `vh`, `dvh`,
 *    `svh`, `lvh`, `dvw`, `svw`, `lvw`, `vmin`, `vmax`;
 *  - `@media` queries on size or orientation (`width`, `height`, `orientation`, `aspect-ratio`, `pointer`, `hover`).
 * Tailwind's screen breakpoints (`sm:` … `2xl:`) are `stock/layout-from-own-width`'s.
 */
const SCREEN_UTILITY = /(?:^|[\s:"'`!-])(?:min-|max-)?(?:h|w|size)-(?:screen|dvh|svh|lvh|dvw|svw|lvw)\b/;
const VIEWPORT_UNIT = /(?:^|[^\w.-])-?\d*\.?\d+(?:vw|vh|dvh|svh|lvh|dvw|svw|lvw|vmin|vmax)\b/;
const SIZE_MEDIA_QUERY = /@media[^{]*\b(?:min-|max-)?(?:width|height|orientation|aspect-ratio|device-width|device-height|pointer|hover)\b/;

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: { description: "A component's CSS depends on its own box, never on the screen" },
        schema: [],
        messages: {
            screenUtility:
                "`{{ found }}` sizes by the screen. Size by the parent (`h-full`, `size-full`) or by a container query: the viewport is the component environment's, not the window's.",
            viewportUnit:
                "A viewport unit ({{ found }}) sizes by the screen. Use the parent's box (%, `h-full`) or a container query unit (`cqw`, `cqh`).",
            mediaQuery:
                'A media query on size, orientation or pointer reads the screen. Use a container query, or read `componentEnvironment.orientation` / `.input`.',
        },
    },
    create(context) {
        /** @param {import('estree').Node} node @param {string} text */
        function check(node, text) {
            const utility = text.match(SCREEN_UTILITY);
            if (utility !== null) context.report({ node, messageId: 'screenUtility', data: { found: utility[0].trim() } });
            const unit = text.match(VIEWPORT_UNIT);
            if (unit !== null) context.report({ node, messageId: 'viewportUnit', data: { found: unit[0].trim() } });
        }
        const scriptVisitor = {
            Literal(node) {
                if (typeof node.value === 'string') check(node, node.value);
            },
            TemplateElement(node) {
                check(node, node.value.cooked ?? '');
            },
        };
        const visitor = visitScriptAndTemplate(context, scriptVisitor, check);

        // The `<style>` blocks and any media query written as text.
        const text = context.sourceCode.text;
        if (context.filename.endsWith('.vue')) {
            const media = text.match(SIZE_MEDIA_QUERY);
            if (media !== null && media.index !== undefined) {
                const start = context.sourceCode.getLocFromIndex(media.index);
                context.report({ loc: start, messageId: 'mediaQuery' });
            }
            for (const style of text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
                const unit = style[1].match(VIEWPORT_UNIT);
                if (unit !== null && unit.index !== undefined) {
                    context.report({
                        loc: context.sourceCode.getLocFromIndex((style.index ?? 0) + style[0].indexOf(style[1]) + unit.index),
                        messageId: 'viewportUnit',
                        data: { found: unit[0].trim() },
                    });
                }
            }
        }

        return visitor;
    },
};
