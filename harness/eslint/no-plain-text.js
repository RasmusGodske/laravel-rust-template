/**
 * The app's own text is translated: a page never holds a sentence in the language it was written in. Words go through the
 * translation function (`{{ t('car-index-title') }}`, `:placeholder="t('...')"`), whose keys the generated types check.
 *
 * Reported in a template: text between tags that holds a word (two letters in a row), a static attribute that people read
 * (`placeholder`, `title`, `aria-label`, `alt`, `label`, `description`, ...) with a word in it, and a string written inside a
 * `{{ }}` or in a directive of such an attribute. Symbols, numbers and punctuation alone are not text (`×`, `…`, `/`, `1`).
 * Data (a name, an amount, what the backend sent) is not written in the template, so it is never touched here.
 */
/** The key given to the translation function: `t('car-index-title')`, or a choice between keys: `t(open ? 'a' : 'b')`. */
const isTranslationKey = (node) => {
    let current = node;
    while (current.parent?.type === 'ConditionalExpression' && current.parent.test !== current)
        current = current.parent;
    const parent = current.parent;
    return parent?.type === 'CallExpression' && parent.callee?.name === 't' && parent.arguments[0] === current;
};
/** A string compared with something is a value the code tests (`kind === 'passkey'`), not text a person reads. */
const isComparison = (node) =>
    (node.parent?.type === 'BinaryExpression' && ['===', '!==', '==', '!=', 'in'].includes(node.parent.operator)) ||
    node.parent?.type === 'SwitchCase';
const WORD = /\p{L}{2,}/u;
const READ_BY_PEOPLE = new Set([
    'placeholder',
    'title',
    'aria-label',
    'aria-description',
    'aria-placeholder',
    'alt',
    'label',
    'description',
    'heading',
    'text',
    'content',
    'empty-text',
    'tooltip',
    'caption',
    'hint',
    'error',
]);

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: { description: 'No plain text in a template outside a translation call' },
        schema: [],
        messages: {
            plainText:
                "Plain text `{{text}}` in a template. Add a key to the module's `translations/en.ftl` (and every other language), run `npm run types:generate`, and use `t('<key>')` in the template.",
            plainAttribute:
                "Plain text `{{text}}` in the attribute `{{name}}`. Use `:{{name}}=\"t('<key>')\"` with a key from the module's `translations/*.ftl`.",
        },
    },
    create(context) {
        const services = context.sourceCode.parserServices;
        if (!services?.defineTemplateBodyVisitor) return {};
        const short = (text) => text.trim().replace(/\s+/g, ' ').slice(0, 40);
        const stringsIn = (expression, report) => {
            const walk = (node) => {
                if (!node || typeof node !== 'object') return;
                if (
                    node.type === 'Literal' &&
                    typeof node.value === 'string' &&
                    WORD.test(node.value) &&
                    !isTranslationKey(node) &&
                    !isComparison(node)
                )
                    report(node);
                if (node.type === 'TemplateElement' && WORD.test(node.value.cooked ?? '')) report(node);
                for (const key of Object.keys(node)) {
                    if (key === 'parent' || key === 'loc' || key === 'range') continue;
                    const value = node[key];
                    if (Array.isArray(value)) value.forEach(walk);
                    else if (value && typeof value.type === 'string') walk(value);
                }
            };
            walk(expression);
        };
        return services.defineTemplateBodyVisitor({
            VText(node) {
                if (WORD.test(node.value))
                    context.report({ node, messageId: 'plainText', data: { text: short(node.value) } });
            },
            VAttribute(node) {
                if (node.directive) {
                    const name = node.key.argument?.name;
                    if (
                        node.key.name.name === 'bind' &&
                        typeof name === 'string' &&
                        READ_BY_PEOPLE.has(name) &&
                        node.value?.expression
                    )
                        stringsIn(node.value.expression, (literal) =>
                            context.report({
                                node: literal,
                                messageId: 'plainAttribute',
                                data: { text: short(String(literal.value?.cooked ?? literal.value)), name },
                            }),
                        );
                    return;
                }
                const name = node.key.name;
                if (READ_BY_PEOPLE.has(name) && node.value && WORD.test(node.value.value))
                    context.report({
                        node,
                        messageId: 'plainAttribute',
                        data: { text: short(node.value.value), name },
                    });
            },
            VExpressionContainer(node) {
                if (node.parent.type !== 'VElement' || !node.expression) return;
                stringsIn(node.expression, (literal) =>
                    context.report({
                        node: literal,
                        messageId: 'plainText',
                        data: { text: short(String(literal.value?.cooked ?? literal.value)) },
                    }),
                );
            },
        });
    },
};
