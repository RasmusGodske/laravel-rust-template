import { problem } from '../lib/files.mjs';
import { bare, rustFacts } from '../lib/rust-facts.mjs';

export const meta = {
    rule: 'R14',
    name: 'middleware-in-routes',
    summary:
        'a module may define middleware (in `middleware/`) but never applies it: `.middleware(`, `.append(`/`.prepend(` of middleware, `with_middleware(`, `middleware.web(` and `Throttle::` attachments appear only under `src/routes/`, and `src/app.rs` only calls `routes::middleware`',
    fix: 'define the middleware in the module`s `middleware/` folder and publish it through `public/`; attach it in `src/routes/` (a group in a `mod.rs` or a route file), and keep `src/app.rs` to `.with_middleware(routes::middleware)`',
};

const ATTACHING = new Set(['middleware']);
/** `.append(` and `.prepend(` are plain methods too: they count when what they attach looks like middleware. */
const LISTS = new Set(['append', 'prepend']);
const MIDDLEWARE_WORD = /middleware|Throttle|Require[A-Z]\w*|SecurityHeaders|Layer\b/;

export function run(root) {
    const problems = [];
    const facts = rustFacts(root, ['src']);
    for (const [file, found] of facts) {
        if (file.startsWith('src/routes/') || found.error) continue;
        const isApp = file === 'src/app.rs';
        const inMiddlewareFolder = /\/middleware\//.test(file);
        const report = (line, what) =>
            problems.push(
                problem(
                    file,
                    line,
                    `${what}: middleware is attached in src/routes/ only${file.startsWith('src/modules/') ? ', a module only defines it' : ''}`,
                ),
            );
        for (const call of found.calls) {
            if (call.kind === 'macro') continue;
            if (call.kind === 'method' && ATTACHING.has(call.name))
                report(call.line, '`.middleware(` attaches middleware');
            else if (call.name === 'with_middleware') {
                // `src/app.rs` hands the whole stack to `routes::middleware` and nothing else.
                if (isApp && call.args.length === 1 && bare(call.args[0]) === 'routes::middleware') continue;
                report(call.line, '`with_middleware(` attaches middleware');
            } else if (
                call.kind === 'method' &&
                ['web', 'api', 'global'].includes(call.name) &&
                call.chain[0] === 'middleware'
            )
                report(call.line, `\`middleware.${call.name}(\` attaches middleware`);
            else if (
                call.kind === 'method' &&
                LISTS.has(call.name) &&
                MIDDLEWARE_WORD.test([...call.args, ...call.chain].join(' '))
            )
                report(call.line, `\`.${call.name}(\` attaches middleware`);
        }
        if (!inMiddlewareFolder)
            for (const path of found.paths)
                if (/^Throttle::/.test(bare(path.path)) || bare(path.path) === 'Throttle')
                    report(path.line, 'a `Throttle::` is attached');
    }
    return problems;
}
