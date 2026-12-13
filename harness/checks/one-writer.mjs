import { problem } from '../lib/files.mjs';
import { bare, calledOnAService, modelWrite, moduleSources } from '../lib/rust.mjs';

export const meta = {
    rule: 'R6',
    name: 'one-writer',
    summary:
        'a table is written only in a `*_creation_service`, `*_update_service` or `*_deletion_service` file of the module that owns it, an on-behalf service never queries or writes itself, and model hooks never do work',
    fix: 'put the write in the entity`s base service (`services/<entity>_creation_service.rs`, `_update_service`, `_deletion_service`) and call that from the on-behalf service; remove the model hook',
};

const WRITER_FILE = /_(?:creation|update|deletion)_service\.rs$/;

export function run(root) {
    const problems = [];
    for (const { file, facts, rest } of moduleSources(root)) {
        if (facts.error) continue;
        const isOnBehalf = rest[0] === 'services' && rest[1] === 'on_behalf';
        const isWriterFile = rest[0] === 'services' && rest.length === 2 && WRITER_FILE.test(file);
        if (isOnBehalf) {
            // What an on-behalf service may not do: it asks the policy and calls base services, nothing else.
            for (const call of facts.calls) {
                const reached =
                    (call.kind === 'macro' && ['create', 'update', 'row'].includes(call.name) && `${call.name}!(`) ||
                    (call.kind === 'path' && /(?:^|::)\w+::query$/.test(bare(call.path)) && '::query(');
                if (reached)
                    problems.push(
                        problem(
                            file,
                            call.line,
                            `an on-behalf service reaches the data itself (\`${reached}\`): call the entity's base service`,
                        ),
                    );
            }
            for (const path of facts.paths) {
                if (/^(?:laravel::)?db::/.test(bare(path.path)))
                    problems.push(
                        problem(
                            file,
                            path.line,
                            `an on-behalf service reaches the data itself (\`${bare(path.path)}\`): call the entity's base service`,
                        ),
                    );
            }
        }
        for (const call of facts.calls) {
            const write = modelWrite(call);
            if (!write || isWriterFile) continue;
            if (call.kind !== 'macro' && calledOnAService(call)) continue;
            problems.push(
                problem(file, call.line, `a write outside a creation, update or deletion service: \`${write}\``),
            );
        }
        for (const attr of facts.attrs) {
            if (attr.name === 'model' && /\bhooks\b/.test(attr.tokens))
                problems.push(
                    problem(file, attr.line, 'a model lifecycle hook: hooks never do work, put it in the base service'),
                );
        }
        for (const impl of facts.impls) {
            if (impl.trait_name && bare(impl.trait_name).split('::').at(-1) === 'Hooks')
                problems.push(
                    problem(file, impl.line, 'a model lifecycle hook: hooks never do work, put it in the base service'),
                );
        }
    }
    return problems;
}
