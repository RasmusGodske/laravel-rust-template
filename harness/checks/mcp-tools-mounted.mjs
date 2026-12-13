import { existsSync } from 'node:fs';
import { filesWith, problem } from '../lib/files.mjs';
import { bare, rustFacts } from '../lib/rust-facts.mjs';
import { moduleDir, modulePaths } from '../lib/modules.mjs';

export const meta = {
    rule: 'R13',
    name: 'mcp-tools-mounted',
    summary:
        'every tool file in a module`s `handlers/mcp/` is in the tool set its `mod.rs` builds (`add_tools`), that tool set is mounted by name in `src/routes/mcp`, and a tool is one call to an on-behalf service',
    fix: 'declare the tool in `handlers/mcp/mod.rs` and add it to the tool set; mount the set in `src/routes/mcp` through `<module>::public::handlers::mcp`; make the tool call the module`s on-behalf service and nothing else',
};

/** Every name a file writes out: the segments of its paths and uses, and what is handed to its macros. */
function namesIn(facts) {
    return new Set([
        ...facts.paths.flatMap((path) => bare(path.path).split('::')),
        ...facts.uses.flatMap((use) => use.path.split('::')),
        ...facts.calls.flatMap((call) => call.args.flatMap((arg) => bare(arg).split('::'))),
    ]);
}

export function run(root) {
    const problems = [];
    const facts = rustFacts(root, ['src/routes/mcp', 'src/modules']);
    const mounted = filesWith(root, 'src/routes/mcp', ['.rs']).flatMap((file) => [
        ...(facts.get(file)?.paths ?? []).map((path) => bare(path.path)),
        ...(facts.get(file)?.uses ?? []).map((use) => use.path),
    ]);
    for (const path of modulePaths(root)) {
        const dir = `${moduleDir(path)}/handlers/mcp`;
        if (!existsSync(`${root}/${dir}`)) continue;
        const toolFiles = filesWith(root, dir, ['.rs']).filter(
            (file) => !file.endsWith('/mod.rs') && file.split('/').length === dir.split('/').length + 1,
        );
        const setFile = `${dir}/mod.rs`;
        const set = existsSync(`${root}/${setFile}`) ? facts.get(setFile) : undefined;
        if (set === undefined) {
            problems.push(
                problem(dir, 0, 'the module has MCP tools but no handlers/mcp/mod.rs: that file is the tool set'),
            );
        } else {
            const last = path.split('/').at(-1);
            if (!mounted.some((name) => name.includes(`${last}::public::handlers::mcp::add_tools`)))
                problems.push(
                    problem(
                        setFile,
                        0,
                        `the tool set of \`${path}\` is never mounted in src/routes/mcp (\`${last}::public::handlers::mcp::add_tools\`), so no client can call it`,
                    ),
                );
        }
        if (set !== undefined && !set.fns.some((fn) => fn.name === 'add_tools' && fn.public))
            problems.push(
                problem(
                    setFile,
                    0,
                    'the tool set has no `pub fn add_tools(tools: &mut Tools)`: that function is what the MCP route mounts',
                ),
            );
        const setNames = set ? namesIn(set) : new Set();
        for (const file of toolFiles) {
            const found = facts.get(file);
            if (!found || found.error) continue;
            const name = file.split('/').at(-1).replace(/\.rs$/, '');
            const tools = found.impls.filter(
                (impl) => impl.trait_name && bare(impl.trait_name).split('::').at(-1) === 'Tool',
            );
            for (const tool of tools) {
                if (set !== undefined) {
                    if (!set.mods.some((declared) => declared.name === name))
                        problems.push(
                            problem(setFile, 0, `the tool file \`${name}\` is not declared here (\`mod ${name};\`)`),
                        );
                    if (!setNames.has(bare(tool.self_ty)))
                        problems.push(
                            problem(
                                file,
                                tool.line,
                                `the tool \`${bare(tool.self_ty)}\` is not in the tool set of ${setFile}, so it is never offered`,
                            ),
                        );
                }
            }
            // A tool calls the on-behalf service; it never writes or queries itself (the same rule as a handler).
            const reaches = (line, what) =>
                problems.push(
                    problem(
                        file,
                        line,
                        `a tool reaches the data itself (${what}): call the module's on-behalf service`,
                    ),
                );
            for (const call of found.calls) {
                if (call.kind === 'macro' && ['create', 'update', 'row'].includes(call.name))
                    reaches(call.line, `${call.name}!(`);
                else if (
                    call.kind === 'path' &&
                    call.path.includes('::') &&
                    ['query', 'find', 'find_or_fail', 'all'].includes(call.name)
                )
                    reaches(call.line, `::${call.name}(`);
            }
            for (const use of found.paths)
                if (/^(?:laravel::)?db::(?:table|query)/.test(bare(use.path))) reaches(use.line, bare(use.path));
            const callsOnBehalf = [...found.paths.map((p) => bare(p.path)), ...found.uses.map((u) => u.path)].some(
                (p) => /OnBehalf/.test(p),
            );
            if (tools.length > 0 && !callsOnBehalf)
                problems.push(problem(file, 1, 'a tool file that never calls an on-behalf service'));
        }
    }
    return problems;
}
