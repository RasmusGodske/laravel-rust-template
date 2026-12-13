/**
 * A request is never made from inside a `watch` or `watchEffect` callback: side effects follow explicit events (a
 * handler that a gesture runs), never a watcher. A watcher fires for every cause of the change (a prop that came back
 * from the server, a reset), so the request goes out for reasons nobody named.
 *
 * Reported: a call on `router` (Inertia), on `axios`, on a form (`form.put(...)`, any receiver whose name ends in
 * `form`), or to `fetch`, anywhere inside the callback of `watch`, `watchEffect`, `watchPostEffect` or `watchSyncEffect`.
 */
const WATCHERS = new Set(['watch', 'watchEffect', 'watchPostEffect', 'watchSyncEffect']);
const REQUEST_METHODS = new Set([
    'get',
    'post',
    'put',
    'patch',
    'delete',
    'visit',
    'reload',
    'replace',
    'submit',
    'request',
    'head',
    'options',
]);

function objectNameOf(callee) {
    if (callee.type !== 'MemberExpression') return null;
    const { object } = callee;
    if (object.type === 'Identifier') return object.name;
    if (object.type === 'MemberExpression' && !object.computed && object.property.type === 'Identifier')
        return object.property.name;
    return null;
}

function isRequest(callee) {
    if (callee.type === 'Identifier') return callee.name === 'fetch' || callee.name === 'axios';
    const object = objectNameOf(callee);
    const method =
        callee.type === 'MemberExpression' && !callee.computed && callee.property.type === 'Identifier'
            ? callee.property.name
            : null;
    if (object === null || method === null) return false;
    if (object === 'axios' || object === 'router') return REQUEST_METHODS.has(method);
    return /form$/i.test(object) && REQUEST_METHODS.has(method);
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: { description: 'No request (router, axios, a form, fetch) inside a watch or watchEffect callback' },
        schema: [],
        messages: {
            requestInWatch:
                'No request inside a {{ watcher }} callback: make it in the handler of the event that causes it (a click, a change, a submit). See harness/docs/checks/no-request-in-watch.md.',
        },
    },
    create(context) {
        return {
            CallExpression(node) {
                if (!isRequest(node.callee)) return;
                for (let ancestor = node.parent, child = node; ancestor; child = ancestor, ancestor = ancestor.parent) {
                    if (
                        ancestor.type === 'CallExpression' &&
                        ancestor.callee.type === 'Identifier' &&
                        WATCHERS.has(ancestor.callee.name) &&
                        ancestor.arguments.includes(child)
                    ) {
                        // The watched source (the first argument of `watch`) is read, not a callback that acts.
                        if (ancestor.callee.name === 'watch' && ancestor.arguments[0] === child) return;
                        context.report({ node, messageId: 'requestInWatch', data: { watcher: ancestor.callee.name } });
                        return;
                    }
                }
            },
        };
    },
};
