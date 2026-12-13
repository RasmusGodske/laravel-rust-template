/**
 * Nothing invents an environment: a `ComponentEnvironmentRoot` is rendered only by the app's root and by the named
 * preview components, which are listed in the rule's `allowed` option (file path fragments). Anywhere else a second
 * root would give a part of the page a different idea of the device than the rest.
 */

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: { description: 'ComponentEnvironmentRoot is rendered only on an allow-list' },
        schema: [{ type: 'object', properties: { allowed: { type: 'array', items: { type: 'string' } } }, additionalProperties: false }],
        messages: {
            root: "A ComponentEnvironmentRoot is created only by the app's root and by a named preview component on the rule's allow-list. Take `componentEnvironment` as a prop instead.",
        },
    },
    create(context) {
        const allowed = context.options[0]?.allowed ?? [];
        if (allowed.some(fragment => context.filename.replaceAll('\\', '/').includes(fragment))) return {};
        const names = new Set(['ComponentEnvironmentRoot', 'ComponentEnvironmentRootConnected']);
        const scriptVisitor = {
            ImportSpecifier(node) {
                if (
                    node.imported.type === 'Identifier' &&
                    names.has(node.imported.name) &&
                    !context.filename.endsWith('.test.ts') &&
                    !context.filename.endsWith('.harness.ts')
                ) {
                    context.report({ node, messageId: 'root' });
                }
            },
        };

        return scriptVisitor;
    },
};
