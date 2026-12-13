import { relative, resolve } from 'node:path';
import * as policy from '../allowedImports.js';
import { importProblem } from '../importPolicy.js';

/**
 * A stock component imports only what lint/allowedImports.js allows: the npm packages named there, for the layers and
 * components named there, and other layers only in the direction written there, always through a folder's index.ts.
 * A project that uses the stock components holds its copy to the same file, so it cannot quietly make a component import
 * a new package.
 *
 * Option `root`: where the stock tree sits, relative to the lint's working folder ('' for this repository).
 *
 * @type {import('eslint').Rule.RuleModule}
 */
export default {
    meta: {
        type: 'problem',
        docs: { description: 'A stock component imports only the packages and layers lint/allowedImports.js allows' },
        schema: [{ type: 'object', properties: { root: { type: 'string' } }, additionalProperties: false }],
        messages: { notAllowed: '{{ message }}' },
    },
    create(context) {
        const root = resolve(context.cwd, context.options[0]?.root ?? '');
        const file = relative(root, context.filename).split('\\').join('/');
        if (file.startsWith('..')) return {};
        const check = (node, specifier) => {
            if (typeof specifier !== 'string') return;
            const message = importProblem({ file, specifier }, policy);
            if (message) context.report({ node, messageId: 'notAllowed', data: { message } });
        };
        return {
            ImportDeclaration: node => check(node, node.source.value),
            ExportAllDeclaration: node => check(node, node.source.value),
            ExportNamedDeclaration: node => node.source && check(node, node.source.value),
            ImportExpression: node => node.source.type === 'Literal' && check(node, node.source.value),
        };
    },
};
