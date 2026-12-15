/**
 * Layout follows the reading direction: `ms-`/`me-`, `ps-`/`pe-`, `start-`/`end-`, `text-start`, `rounded-s`, `border-e`, never
 * the physical `ml-`, `pr-`, `left-`, `text-left`, `rounded-l`, `border-r`. A page then lays itself out the other way round for a
 * right-to-left language without a change.
 *
 * Reported: a class in a class string (a `class` attribute, a `:class` expression, or a string passed to `cn`/`cva`) whose Tailwind
 * utility is physical. A thing that must stay put whatever the direction (a number, a chart, a phone number) carries `dir="ltr"` or
 * is centred; a deliberate physical class gets a disable comment that says why.
 */
const PHYSICAL = [
    /^-?(ml|mr|pl|pr)-/,
    /^-?(left|right)-/,
    /^text-(left|right)$/,
    /^(float|clear)-(left|right)$/,
    /^rounded-(l|r|tl|tr|bl|br)(-|$)/,
    /^border-(l|r)(-|$)/,
    /^scroll-(ml|mr|pl|pr)-/,
];
/**
 * Physical on purpose: the centring pair `left-1/2` with `-translate-x-1/2` (both physical, so both stay put), and a class chosen by
 * a physical edge (`data-[side=left]:...`, the sidebar's `side` prop) which names the edge, not the reading direction.
 */
const EXCEPT = [/^-?(left|right)-(1\/2|\[50%\])$/];

/** The utility of a class: what is left after its variants (`md:`, `[&>svg]:`, `data-[side=left]:`). */
function utilityOf(token) {
    let depth = 0;
    let last = -1;
    for (let index = 0; index < token.length; index++) {
        const char = token[index];
        if (char === '[' || char === '(') depth++;
        else if (char === ']' || char === ')') depth--;
        else if (char === ':' && depth === 0) last = index;
    }
    return token
        .slice(last + 1)
        .replace(/^!/, '')
        .replace(/!$/, '');
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: { description: 'Layout uses start and end, never left and right' },
        schema: [],
        messages: {
            physical:
                '`{{token}}` is a physical direction. Use the logical one (`ms-`/`me-`, `ps-`/`pe-`, `start-`/`end-`, `text-start`/`text-end`, `rounded-s`/`rounded-e`, `border-s`/`border-e`, `gap` instead of `space-x`) so the page follows the reading direction.',
        },
    },
    create(context) {
        const check = (node, text) => {
            for (const token of text.split(/\s+/)) {
                if (!token) continue;
                const utility = utilityOf(token);
                if (EXCEPT.some((pattern) => pattern.test(utility))) continue;
                if (/side=(left|right)|collapsible=offcanvas/.test(token)) continue;
                if (PHYSICAL.some((pattern) => pattern.test(utility)))
                    context.report({ node, messageId: 'physical', data: { token } });
            }
        };
        const inClassContext = (node) => {
            let current = node.parent;
            while (current) {
                if (
                    current.type === 'CallExpression' &&
                    ['cn', 'cva', 'clsx', 'twMerge'].includes(current.callee?.name)
                )
                    return true;
                if (current.type === 'VAttribute')
                    return current.directive ? current.key.argument?.name === 'class' : current.key.name === 'class';
                if (
                    current.type === 'Property' &&
                    ['base', 'class', 'className', 'variant', 'size'].includes(current.key?.name ?? current.key?.value)
                )
                    return true;
                if (current.type === 'VariableDeclarator' || current.type === 'Program') return false;
                current = current.parent;
            }
            return false;
        };
        const script = {
            Literal(node) {
                if (typeof node.value === 'string' && inClassContext(node)) check(node, node.value);
            },
            TemplateElement(node) {
                if (inClassContext(node)) check(node, node.value.cooked ?? node.value.raw);
            },
        };
        const services = context.sourceCode.parserServices;
        if (services?.defineTemplateBodyVisitor)
            return services.defineTemplateBodyVisitor(
                {
                    ...script,
                    VAttribute(node) {
                        if (!node.directive && node.key.name === 'class' && node.value)
                            check(node.value, node.value.value);
                    },
                },
                script,
            );
        return script;
    },
};
