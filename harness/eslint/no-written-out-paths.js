/**
 * A page links and visits through the generated route helpers (`show(id)`, `signOut()`), never through a path written out:
 * renaming a path then fails at build time everywhere it is used, instead of leaving broken links behind.
 *
 * Reported: a string, or the start of a template literal, that begins like a path (`/cars`, `/app/cars/${id}`), in a
 * script or in a template attribute or expression. A lone `/` and strings that only contain a slash (`'a/b'`) are not
 * paths. Import sources are not either. Fixtures and tests, which describe what the backend sends, are exempt in the
 * config, not here.
 */
const PATH = /^\/[A-Za-z0-9_.{~%-]/;

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: { description: 'No path written out in a page: use the generated route helpers' },
        schema: [],
        messages: {
            writtenOutPath:
                "The path `{{path}}` is written out. Use the route helper generated for its handler, e.g. `import { show } from '@/domain-components/modules/<module>/generated/actions/handlers/web'`, so a renamed path fails the build here too.",
        },
    },
    create(context) {
        const check = (node, text) => {
            if (!PATH.test(text)) return;
            const parent = node.parent;
            if (
                parent &&
                ['ImportDeclaration', 'ExportNamedDeclaration', 'ExportAllDeclaration', 'ImportExpression'].includes(
                    parent.type,
                )
            )
                return;
            context.report({ node, messageId: 'writtenOutPath', data: { path: text.split('${')[0] } });
        };
        const script = {
            Literal(node) {
                if (typeof node.value === 'string') check(node, node.value);
            },
            TemplateLiteral(node) {
                const first = node.quasis[0];
                if (first) check(node, first.value.cooked ?? first.value.raw);
            },
        };
        const services = context.sourceCode.parserServices;
        if (services?.defineTemplateBodyVisitor) {
            const template = {
                ...script,
                VAttribute(node) {
                    if (!node.directive && node.value && typeof node.value.value === 'string')
                        check(node.value, node.value.value);
                },
            };
            return services.defineTemplateBodyVisitor(template, script);
        }
        return script;
    },
};
