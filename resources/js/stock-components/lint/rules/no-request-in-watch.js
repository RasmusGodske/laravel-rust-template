/**
 * A request is never made from inside a `watch` or `watchEffect` callback: side effects follow explicit events (a
 * handler a person's gesture runs), never a watcher. A watcher fires for every cause of the change
 * (a prop that came back from the server, a reset, a test's own step), so the request goes out for reasons nobody
 * named, and nothing can wait for it.
 *
 * Reported: a call on `router` (Inertia), on `axios`, on a form (`form.put(...)`, `useForm`'s result under any name ending
 * in `form`), or to `fetch`, anywhere inside the callback of `watch`, `watchEffect`, `watchPostEffect` or `watchSyncEffect`.
 * A watcher that really must (a debounced search over a value the page has no event for) says why with
 * `// eslint-disable-next-line stock/no-request-in-watch -- reason`.
 */
const WATCHERS = new Set(['watch', 'watchEffect', 'watchPostEffect', 'watchSyncEffect']);
const REQUEST_METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'visit', 'reload', 'replace', 'submit', 'request', 'head', 'options']);

/** The name of the object a method is called on: `router` in `router.get(...)`, `form` in `state.form.put(...)`, or null. */
function objectNameOf(callee) {
    if (callee.type !== 'MemberExpression') return null;
    const { object } = callee;
    if (object.type === 'Identifier') return object.name;
    if (object.type === 'MemberExpression' && !object.computed && object.property.type === 'Identifier') return object.property.name;

    return null;
}

function isRequest(callee) {
    if (callee.type === 'Identifier') return callee.name === 'fetch' || callee.name === 'axios';
    const object = objectNameOf(callee);
    const method = callee.type === 'MemberExpression' && !callee.computed && callee.property.type === 'Identifier' ? callee.property.name : null;
    if (object === null || method === null) return false;
    if (object === 'axios' || object === 'router') return REQUEST_METHODS.has(method);

    return /form$/i.test(object) && REQUEST_METHODS.has(method);
}

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: {
            description: 'No request (router, axios, a form, fetch) inside a watch or watchEffect callback: side effects follow explicit events',
        },
        schema: [],
        messages: {
            requestInWatch:
                'No request inside a {{ watcher }} callback: make it in the handler of the event that causes it (a click, a change, a submit), so every cause of the change runs the same code.',
        },
    },
    create(context) {
        return {
            CallExpression(node) {
                if (!isRequest(node.callee)) return;
                // Inside the callback (or a function inside it) of a watcher: an ancestor watcher call that has this call within its arguments.
                for (let ancestor = node.parent, child = node; ancestor; child = ancestor, ancestor = ancestor.parent) {
                    if (
                        ancestor.type === 'CallExpression' &&
                        ancestor.callee.type === 'Identifier' &&
                        WATCHERS.has(ancestor.callee.name) &&
                        ancestor.arguments.includes(child)
                    ) {
                        // The watched source (`watch(() => router.page, ...)` first argument) is not a callback that acts.
                        if (ancestor.callee.name === 'watch' && ancestor.arguments[0] === child) return;
                        context.report({ node, messageId: 'requestInWatch', data: { watcher: ancestor.callee.name } });

                        return;
                    }
                }
            },
        };
    },
};
