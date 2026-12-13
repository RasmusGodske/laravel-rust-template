/**
 * A page declares its props as the type generated from the Rust struct its handler renders:
 * `defineProps<CarIndex>()`, with the type imported from the `generated/` folder of its module.
 *
 * The generated type comes from the Rust struct, so when the backend renames or removes a field, the type check
 * fails on the page instead of the page reading `undefined` in production. Runtime props (`defineProps({ car: Object })`)
 * and hand-written prop types describe what the page hopes to get, which nothing checks against what the backend sends.
 * Client-only props (validation errors, the environment) may be added with an intersection: `CarForm & { errors: Errors }`.
 */
const GENERATED = /(^|\/)generated(\/|$)/;

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: {
            description: 'Pages type their props with the generated type of the Rust struct their handler renders',
        },
        schema: [],
        messages: {
            runtimeProps:
                'Declare the page props as the generated type: defineProps<CarIndex>() with CarIndex imported from the generated/ folder of the module, not runtime props.',
            notGenerated:
                'The page props type must be the generated type of the Rust struct the handler renders, imported from a generated/ folder, not a type written in the frontend.',
        },
    },
    create(context) {
        const generatedNames = new Set();
        return {
            ImportDeclaration(node) {
                if (typeof node.source.value !== 'string' || !GENERATED.test(node.source.value)) return;
                for (const specifier of node.specifiers) generatedNames.add(specifier.local.name);
            },
            'CallExpression[callee.name="defineProps"]:exit'(node) {
                const typeArguments = node.typeArguments ?? node.typeParameters;
                if (!typeArguments || typeArguments.params.length === 0) {
                    context.report({ node, messageId: 'runtimeProps' });
                    return;
                }
                const propsType = typeArguments.params[0];
                // The generated type, optionally widened with client-only props: `Generated & { errors: ... }`.
                const members = propsType.type === 'TSIntersectionType' ? propsType.types : [propsType];
                const isGenerated = members.some(
                    (member) =>
                        member.type === 'TSTypeReference' &&
                        member.typeName.type === 'Identifier' &&
                        generatedNames.has(member.typeName.name),
                );
                if (!isGenerated) context.report({ node: propsType, messageId: 'notGenerated' });
            },
        };
    },
};
