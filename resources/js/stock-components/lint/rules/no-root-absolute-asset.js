/**
 * A component's picture comes with the component: `import logo from './logo.svg'`, then `:src="logo"`. It is never named by an address
 * that starts at the server's root (`src="/img/logo.svg"`, `'/images/…'` in a script): that file lives in the app's public folder, so the
 * component draws only inside that app, and a design shown outside the app (or another app on the package) shows a broken image.
 *
 * Flags a template attribute that loads a resource (`src`, `srcset`, `poster`) with a value starting with a single `/`, and a string
 * in a script that starts with `/img/`, `/images/`, `/build/`, `/storage/`, `/assets/` or `/fonts/`. A link's `href` is a page address,
 * not an asset, and is not checked.
 */
const ASSET_ATTRIBUTES = new Set(['src', 'srcset', 'poster']);
const ROOT_ADDRESS = /^\/(?!\/)/;
const ASSET_FOLDER = /^\/(img|images|build|storage|assets|fonts)\//;

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: { description: "A component names its pictures by an import, never by an address at the server's root" },
        schema: [],
        messages: {
            rootAddress:
                "This picture is named by an address at the server's root ({{ address }}). Put the file beside the component and import it, so the component draws wherever it is used.",
        },
    },
    create(context) {
        const parser = context.sourceCode.parserServices;
        // A test asserts on the addresses it was given; only a component or a fixture names a picture it draws.
        const isTest = /\.(test|harness)\.[jt]s$/.test(context.filename ?? '');
        const script = {
            Literal(node) {
                if (!isTest && typeof node.value === 'string' && ASSET_FOLDER.test(node.value))
                    context.report({ node, messageId: 'rootAddress', data: { address: node.value } });
            },
        };
        if (!parser?.defineTemplateBodyVisitor) return script;

        return parser.defineTemplateBodyVisitor(
            {
                VAttribute(node) {
                    if (node.directive) return;
                    const name = node.key.name;
                    const value = node.value?.value;
                    if (typeof name === 'string' && ASSET_ATTRIBUTES.has(name) && typeof value === 'string' && ROOT_ADDRESS.test(value)) {
                        context.report({ node, messageId: 'rootAddress', data: { address: value } });
                    }
                },
            },
            script,
        );
    },
};
