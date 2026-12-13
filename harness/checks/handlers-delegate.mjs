import { problem } from '../lib/files.mjs';
import { bare, calledOnAService, modelWrite, moduleSources } from '../lib/rust.mjs';

export const meta = {
    rule: 'R6',
    name: 'handlers-delegate',
    summary:
        'a handler is a one-liner: it takes the actor and calls a data view or an on-behalf service, and never writes, queries, reads a model or asks a policy itself',
    fix: 'move the write into the entity`s base service, the read into its query service, and call the on-behalf service or data view from the handler',
};

const QUERIES = new Set(['query', 'find', 'find_or_fail', 'first_where', 'all']);
const OWN_MODULE = /^(?:super|crate::modules::[\w:]+)::/;
/** What a handler of an actor's request must call. A webhook has no actor and may call a base service. */
const DELEGATE_NAME = /(?:OnBehalfService|DataView)$/;

export function run(root) {
    const problems = [];
    for (const { file, facts, rest } of moduleSources(root)) {
        if (rest[0] !== 'handlers' && rest[0] !== 'middleware') continue;
        if (facts.error) continue;
        const isHandler = rest[0] === 'handlers' && rest.length >= 3 && rest.at(-1) !== 'mod.rs';
        const add = (line, what) =>
            problems.push(
                problem(file, line, `a handler ${what}: delegate to the module's on-behalf service or data view`),
            );
        for (const call of facts.calls) {
            if (call.kind === 'macro') {
                if (modelWrite(call)) add(call.line, 'writes through a model macro');
                continue;
            }
            const write = modelWrite(call, ['delete', 'destroy', 'save', 'insert', 'upsert']);
            if (write && !(call.kind === 'method' && calledOnAService(call)))
                add(call.line, 'writes through a model or query');
            if (call.kind === 'path' && call.path.includes('::') && QUERIES.has(call.name))
                add(call.line, 'queries a model or the query builder');
        }
        for (const path of facts.paths) {
            if (/^(?:laravel::)?db::(?:table|query|raw|transaction)/.test(bare(path.path)))
                add(path.line, 'uses the database directly');
        }
        if (rest[0] === 'handlers') {
            const named = [...facts.uses, ...facts.paths.map((path) => ({ line: path.line, path: bare(path.path) }))];
            for (const { line, path } of named) {
                if (OWN_MODULE.test(path) && /::models(?:::|$)/.test(path)) add(line, 'imports a model');
                else if (OWN_MODULE.test(path) && /::services::(?!on_behalf(?:::|$))\w+/.test(path))
                    add(line, 'imports a base service: only on-behalf services');
            }
        }
        if (isHandler && rest[1] !== 'webhooks') {
            const names = [...facts.uses.map((use) => use.path), ...facts.paths.map((path) => bare(path.path))];
            const delegates = names.some((path) =>
                path
                    .split('::')
                    .some(
                        (segment) => DELEGATE_NAME.test(segment) || segment === 'on_behalf' || segment === 'data_views',
                    ),
            );
            if (!delegates)
                problems.push(
                    problem(
                        file,
                        1,
                        'a handler that calls no data view and no on-behalf service: it is a one-liner over one of them',
                    ),
                );
        }
    }
    return problems;
}
