/**
 * Runs the same visitor over a component's script and its template, and gives it the class and style text of the
 * template's plain attributes. Shared by the component-environment rules.
 *
 * @param {import('eslint').Rule.RuleContext} context
 * @param {Record<string, Function>} scriptVisitor handlers for the script and template expressions
 * @param {(node: import('estree').Node, text: string) => void} [onAttributeText] a static attribute's text (class, style)
 * @param {Record<string, Function>} [templateVisitor] handlers for template elements and attributes only
 */
export function visitScriptAndTemplate(context, scriptVisitor, onAttributeText, templateVisitor = {}) {
    const parserServices = context.sourceCode.parserServices;
    if (parserServices?.defineTemplateBodyVisitor) {
        return parserServices.defineTemplateBodyVisitor(
            {
                ...scriptVisitor,
                ...templateVisitor,
                'VAttribute[directive=false] > VLiteral'(node) {
                    onAttributeText?.(node, String(node.value));
                },
            },
            scriptVisitor,
        );
    }

    return scriptVisitor;
}

/** The text of a string literal or a template literal with no holes, else null. */
export function stringOf(node) {
    if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
    if (node.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis.map(quasi => quasi.value.cooked ?? '').join('');

    return null;
}
