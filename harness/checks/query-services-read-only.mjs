import { problem } from '../lib/files.mjs';
import { bare, moduleSources, modelWrite } from '../lib/rust.mjs';

export const meta = {
    rule: 'R5',
    name: 'query-services-read-only',
    summary:
        'a query service (`*_query_service`, `*_query_on_behalf_service`) only reads: it never writes through a model or the query builder, and never calls a creation, update or deletion service (their `can_` rules are questions, not writes)',
    fix: 'move the write into the entity`s creation, update or deletion service, and call that from the service that acts; a service that both reads and writes is two services',
};

const WRITER_SERVICE = /^\w*(?:Creation|Update|Deletion)(?:OnBehalf)?Service$/;

export function run(root) {
    const problems = [];
    for (const { file, facts, role, rest } of moduleSources(root)) {
        const name = rest.at(-1) ?? '';
        if (role !== 'services' || !/_query(?:_on_behalf)?_service\.rs$/.test(name)) continue;
        if (facts.error) continue;
        for (const call of facts.calls) {
            const write = modelWrite(call, ['delete', 'destroy', 'insert', 'upsert', 'save']);
            if (write)
                problems.push(
                    problem(
                        file,
                        call.line,
                        `a query service writes (\`${write}\`): reading and writing are two services`,
                    ),
                );
        }
        for (const path of facts.paths) {
            const segments = bare(path.path).split('::');
            const at = segments.findIndex((segment) => WRITER_SERVICE.test(segment));
            const action = segments[at + 1];
            if (at >= 0 && action && !action.startsWith('can_'))
                problems.push(
                    problem(
                        file,
                        path.line,
                        `a query service calls \`${segments[at]}::${action}\`, which changes something: reading and writing are two services`,
                    ),
                );
        }
    }
    return problems;
}
