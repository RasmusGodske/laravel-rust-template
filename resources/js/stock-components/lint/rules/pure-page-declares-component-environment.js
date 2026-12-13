/**
 * Every pure page (`*PurePage.vue`) declares `componentEnvironment` as a prop. A page is two files: the connected page
 * gets the environment from the one root at the top with one call and passes it to the pure page, and from there it is
 * props all the way down. A pure page that does not declare it cannot hand the environment on to the overlays, dialogs
 * and previews it renders, now or when it gains one.
 *
 * The declaration is read from the code, not the text: a key of the runtime props object, or a member of the type given
 * to `defineProps` (a literal, an intersection, or an interface or type alias of the same file). A type that is only
 * imported cannot be read, so the page names the prop next to it, in an intersection.
 */
const PROP = 'componentEnvironment';

/** @param {import('estree').Node & Record<string, any>} node */
function keyName(node) {
    if (node.key?.type === 'Identifier') return node.key.name;
    if (node.key?.type === 'Literal') return String(node.key.value);

    return null;
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: { description: 'A pure page declares the componentEnvironment prop' },
        schema: [],
        messages: {
            missing:
                'A pure page declares `componentEnvironment` (type `ComponentEnvironment`, required) as a prop: the connected page passes it from the root with `useComponentEnvironment()`.',
        },
    },
    create(context) {
        if (!context.filename.endsWith('PurePage.vue')) return {};
        /** @type {Map<string, any>} */
        const declaredTypes = new Map();
        let definePropsNode = null;

        /** @param {any} type @param {Set<string>} seen */
        function typeHasProp(type, seen = new Set()) {
            if (!type) return false;
            switch (type.type) {
                case 'TSTypeLiteral':
                    return type.members.some(member => keyName(member) === PROP);
                case 'TSInterfaceBody':
                    return type.body.some(member => keyName(member) === PROP);
                case 'TSIntersectionType':
                    return type.types.some(inner => typeHasProp(inner, seen));
                case 'TSTypeReference': {
                    const name = type.typeName?.type === 'Identifier' ? type.typeName.name : null;
                    if (name === null || seen.has(name) || !declaredTypes.has(name)) return false;
                    seen.add(name);

                    return typeHasProp(declaredTypes.get(name), seen);
                }
                default:
                    return false;
            }
        }

        const scriptVisitor = {
            TSInterfaceDeclaration(node) {
                declaredTypes.set(node.id.name, node.body);
            },
            TSTypeAliasDeclaration(node) {
                declaredTypes.set(node.id.name, node.typeAnnotation);
            },
            CallExpression(node) {
                if (node.callee.type === 'Identifier' && node.callee.name === 'defineProps') definePropsNode = node;
            },
            'Program:exit'(program) {
                let declared = false;
                if (definePropsNode !== null) {
                    const argument = definePropsNode.arguments[0];
                    if (argument?.type === 'ArrayExpression')
                        declared = argument.elements.some(element => element?.type === 'Literal' && element.value === PROP);
                    if (argument?.type === 'ObjectExpression') declared = argument.properties.some(property => keyName(property) === PROP);
                    const typeArguments = definePropsNode.typeArguments ?? definePropsNode.typeParameters;
                    if (typeArguments) declared = declared || typeHasProp(typeArguments.params[0]);
                }
                if (!declared)
                    context.report({ node: definePropsNode ?? program, messageId: 'missing', loc: definePropsNode?.loc ?? { line: 1, column: 0 } });
            },
        };
        const parserServices = context.sourceCode.parserServices;
        if (parserServices?.defineTemplateBodyVisitor) return parserServices.defineTemplateBodyVisitor({}, scriptVisitor);

        return scriptVisitor;
    },
};
