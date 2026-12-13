import { visitScriptAndTemplate } from './visit.js';

/**
 * Only the stock overlays render outside their place, and only into the viewport of the component environment; z-index
 * is a named layer.
 *
 * Flags:
 *  - a `<Teleport>` / `<teleport>` (the stock overlays are left out in `eslint.config.js`), and the Reka and SDK portals
 *    imported by name where a component draws its own;
 *  - `position: fixed` (the `fixed` utility), the top layer (`showModal`, `showPopover`, the `popover` attribute);
 *  - a z-index that is not a named layer: `z-10`, `z-[999]`, `z-index: 50` (`z-modal`, `z-popover`
 *    and `z-0` / `z-10` inside a component that isolates its own stacking are allowed with `allowSmall`).
 */
const FIXED = /(?:^|[\s:"'`!])-?fixed(?=$|[\s"'`])/;
/** A lone `fixed` is a value (`layout="fixed"`), not a class list. */
const isLoneWord = text => text.trim() === 'fixed';
const NUMERIC_Z = /(?:^|[\s:"'`!])-?z-(?:\d+|\[[^\]]+\])(?=$|[\s"'`])/;
const SMALL_Z = /(?:^|[\s:"'`!])-?z-(?:0|10|20|30|40|50|\d)(?=$|[\s"'`])/;
const PORTALS = new Set([
    'PopoverPortal',
    'DialogPortal',
    'TooltipPortal',
    'SelectPortal',
    'DropdownMenuPortal',
    'ContextMenuPortal',
    'HoverCardPortal',
    'MenubarPortal',
    'NavigationMenuPortal',
    'ComboboxPortal',
    'ToastPortal',
    'AlertDialogPortal',
]);

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: { description: "Overlays render only into the component environment's viewport, on a named layer" },
        schema: [{ type: 'object', properties: { allowSmallZIndex: { type: 'boolean' } }, additionalProperties: false }],
        messages: {
            teleport:
                'Nothing renders outside its place but the stock overlays, and those only into `componentEnvironment.viewport`. Use Modal, Popover, Tooltip or a menu.',
            portal: 'A portal draws outside its place. Only the stock overlays do, into `componentEnvironment.viewport` (their `to` / `to` prop).',
            fixed: "`fixed` positions against the screen. Use `absolute` inside the component's own box, or a stock overlay.",
            topLayer: "`{{ name }}` puts the element in the browser's top layer, above the viewport that previews clip. Use a stock overlay.",
            zIndex: 'A numeric z-index (`{{ found }}`) is a guess about what is above what. Use a named layer (`z-modal`, `z-popover`) in a stock overlay.',
        },
    },
    create(context) {
        const allowSmall = context.options[0]?.allowSmallZIndex === true;
        /** @param {import('estree').Node} node @param {string} text */
        function checkClassText(node, text) {
            if (FIXED.test(text) && !isLoneWord(text)) context.report({ node, messageId: 'fixed' });
            const z = text.match(NUMERIC_Z);
            if (z !== null && !(allowSmall && SMALL_Z.test(z[0]))) context.report({ node, messageId: 'zIndex', data: { found: z[0].trim() } });
        }
        const scriptVisitor = {
            Literal(node) {
                if (typeof node.value === 'string') checkClassText(node, node.value);
            },
            TemplateElement(node) {
                checkClassText(node, node.value.cooked ?? '');
            },
            ImportSpecifier(node) {
                if (node.imported.type === 'Identifier' && PORTALS.has(node.imported.name)) context.report({ node, messageId: 'portal' });
            },
            CallExpression(node) {
                const callee = node.callee;
                if (
                    callee.type === 'MemberExpression' &&
                    callee.property.type === 'Identifier' &&
                    ['showModal', 'showPopover'].includes(callee.property.name)
                ) {
                    context.report({ node, messageId: 'topLayer', data: { name: callee.property.name } });
                }
            },
            Property(node) {
                if (node.key.type === 'Identifier' && node.key.name === 'zIndex' && node.value.type === 'Literal') {
                    context.report({ node, messageId: 'zIndex', data: { found: `zIndex: ${node.value.value}` } });
                }
            },
        };
        const templateVisitor = {
            VElement(node) {
                if (node.rawName === 'Teleport' || node.rawName === 'teleport') context.report({ node, messageId: 'teleport' });
                if (PORTALS.has(node.rawName)) context.report({ node, messageId: 'portal' });
            },
            'VAttribute[directive=false]'(node) {
                if (node.key.name === 'popover') context.report({ node, messageId: 'topLayer', data: { name: 'popover' } });
            },
        };

        const visitor = visitScriptAndTemplate(context, scriptVisitor, checkClassText, templateVisitor);

        if (context.filename.endsWith('.vue')) {
            for (const style of context.sourceCode.text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
                const fixed = style[1].match(/position\s*:\s*fixed/);
                if (fixed !== null && fixed.index !== undefined) {
                    context.report({
                        loc: context.sourceCode.getLocFromIndex((style.index ?? 0) + style[0].indexOf(style[1]) + fixed.index),
                        messageId: 'fixed',
                    });
                }
                const z = style[1].match(/z-index\s*:\s*(-?\d+)/);
                if (z !== null && z.index !== undefined && !(allowSmall && Math.abs(Number(z[1])) <= 50)) {
                    context.report({
                        loc: context.sourceCode.getLocFromIndex((style.index ?? 0) + style[0].indexOf(style[1]) + z.index),
                        messageId: 'zIndex',
                        data: { found: `z-index: ${z[1]}` },
                    });
                }
            }
        }

        return visitor;
    },
};
