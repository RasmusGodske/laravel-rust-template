/**
 * A page or a component of a project draws its controls with the stock components, never with the raw element:
 * `<Button>` for a `<button>`, `<TextInput>` for an `<input>`, `<Select>` for a `<select>`, `<Textarea>`, `<LinkButton>` for
 * an `<a href>`. Only a stock control is named, labelled and styled the same way every time, and looks and behaves as the
 * rest of the project does.
 *
 * Left alone: `<input type="hidden">` and `<input type="file">` (no stock component draws them), the stock components
 * themselves (they build the controls out of the raw elements), tests and sample data. An unavoidable use says why, in
 * `eslint-disable-next-line stock/canonical-controls-only -- reason`; the list of those only shrinks.
 *
 * ESLint here is not type-aware, so the rule reads the template: which element, and its static `type`.
 */
const RAW_ELEMENT = {
    button: 'Button',
    select: 'Select',
    textarea: 'Textarea',
    a: 'LinkButton',
};

/** What an `<input type=...>` is drawn with; a type no canonical draws is not reported. */
const INPUT_CANONICAL = {
    text: 'TextInput',
    search: 'TextInput',
    email: 'TextInput',
    password: 'TextInput',
    url: 'TextInput',
    tel: 'TextInput',
    number: 'NumberInput',
    checkbox: 'Checkbox',
    radio: 'SegmentedControl',
    date: 'DateInput',
    'datetime-local': 'DateTimeInput',
};
const INPUT_NOT_REPORTED = new Set(['hidden', 'file', 'range', 'color', 'image']);

/** The static value of an attribute, or undefined when there is none or it is bound. */
function staticAttribute(node, name) {
    const attribute = node.startTag.attributes.find(candidate => !candidate.directive && candidate.key.name === name);

    return attribute?.value?.value;
}

const hasAttribute = (node, name) =>
    node.startTag.attributes.some(attribute =>
        attribute.directive ? attribute.key.name.name === 'bind' && attribute.key.argument?.name === name : attribute.key.name === name,
    );

const isBoundType = node =>
    node.startTag.attributes.some(attribute => attribute.directive && attribute.key.name.name === 'bind' && attribute.key.argument?.name === 'type');

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: { description: 'Controls are drawn with the stock components, never a raw element' },
        schema: [],
        messages: {
            rawElement:
                'Use <{{ canonical }}> from the stock components, not a raw <{{ element }}>: only a stock control looks and behaves the same way everywhere. If it cannot be, say why: `eslint-disable-next-line stock/canonical-controls-only -- reason`.',
        },
    },
    create(context) {
        const parser = context.sourceCode.parserServices;
        if (!parser?.defineTemplateBodyVisitor) return {};
        if (/\/stock-components\/(primitives|patterns|shells|ui)\//.test(context.filename ?? '')) return {};

        return parser.defineTemplateBodyVisitor(
            {
                VElement(node) {
                    const element = node.rawName;
                    if (element === 'input') {
                        const type = staticAttribute(node, 'type') ?? (isBoundType(node) ? undefined : 'text');
                        if (type === undefined || INPUT_NOT_REPORTED.has(type)) return;
                        const canonical = INPUT_CANONICAL[type] ?? 'TextInput';
                        context.report({ node, messageId: 'rawElement', data: { element: 'input', canonical } });

                        return;
                    }
                    if (!(element in RAW_ELEMENT)) return;
                    // Only a link (an `<a>` with an address) is a control; an anchor with none is a target.
                    if (element === 'a' && !hasAttribute(node, 'href')) return;
                    context.report({
                        node,
                        messageId: 'rawElement',
                        data: { element: element === 'a' ? 'a href' : element, canonical: RAW_ELEMENT[element] },
                    });
                },
            },
            {},
        );
    },
};
