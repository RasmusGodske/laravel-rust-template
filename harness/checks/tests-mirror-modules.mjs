import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { problem, read } from '../lib/files.mjs';

export const meta = {
    rule: 'R24',
    name: 'tests-mirror-modules',
    summary:
        'integration tests live in one binary under tests/modules, in the tree of src/modules, every test file is declared so it runs, and every page has a smoke test, and a browser test sits in the folder of its page, under its module, or is a flow in tests/browser',
    fix: 'put the test file in the folder of the module it tests (`tests/modules/<module>/`, nested modules as `modules/<module>/`), and declare it with `mod <name>;` in that folder`s mod.rs; the tests of a page are in `tests/modules/<module>/browser/pages/<Page>/` (its smoke test is `smoke.spec.ts`), a click-through across pages is `tests/browser/<flow>.spec.ts`',
};

/** Folders and files under `dir` ([relative path of each file]); a folder next to a file of its name holds that file's data. */
function* testFiles(root, dir, relative = '') {
    for (const entry of readdirSync(join(root, dir, relative)).sort()) {
        const path = relative ? `${relative}/${entry}` : entry;
        if (statSync(join(root, dir, path)).isDirectory()) {
            if (existsSync(join(root, dir, `${path}.rs`)) || entry === 'browser') continue;
            yield* testFiles(root, dir, path);
        } else if (entry.endsWith('.rs')) yield path;
    }
}

export function run(root) {
    const problems = [];
    if (!existsSync(join(root, 'tests'))) return problems;
    // Cargo builds every top-level file of tests/ as its own binary: there is the one under tests/modules instead.
    for (const entry of readdirSync(join(root, 'tests'))) {
        if (entry !== 'modules' && entry !== 'browser')
            problems.push(
                problem(
                    `tests/${entry}`,
                    0,
                    'outside tests/modules and tests/browser: every integration test lives in the one binary under tests/modules, in the tree of src/modules, and a click-through flow is a browser test in tests/browser',
                ),
            );
    }
    problems.push(...browserTests(root));
    if (!existsSync(join(root, 'tests/modules'))) return problems;
    for (const file of testFiles(root, 'tests/modules')) {
        if (file === 'main.rs') continue;
        const parts = file.split('/');
        const name = parts.pop();
        // The folders alternate: a module, then `modules` and a sub-module, as in src/modules.
        const folders = [];
        let backend = 'src/modules';
        let expectModule = true;
        let shapeOk = true;
        for (const folder of parts) {
            if (expectModule) {
                backend = `${backend}/${folder}`;
                if (!existsSync(join(root, backend))) shapeOk = false;
                folders.push(folder);
                expectModule = false;
            } else if (folder === 'modules') {
                backend = `${backend}/modules`;
                expectModule = true;
            } else shapeOk = false;
        }
        if (!shapeOk || (expectModule && name !== 'mod.rs') || parts.length === 0)
            problems.push(
                problem(
                    `tests/modules/${file}`,
                    0,
                    parts.length === 0
                        ? 'a test file outside any module folder'
                        : `no module at ${backend}: a test folder is a module of src/modules (nested ones as modules/<name>)`,
                ),
            );
        // Every file is declared by its folder's mod.rs (or main.rs), or it never runs.
        const parent = parts.length === 0 ? 'main.rs' : `${parts.join('/')}/mod.rs`;
        const module = name === 'mod.rs' ? parts[parts.length - 1] : name.replace(/\.rs$/, '');
        const declaring =
            name === 'mod.rs' ? (parts.length > 1 ? `${parts.slice(0, -1).join('/')}/mod.rs` : 'main.rs') : parent;
        if (existsSync(join(root, 'tests/modules', declaring))) {
            const text = read(root, `tests/modules/${declaring}`);
            if (!new RegExp(`^\\s*(?:pub\\s+)?mod\\s+${module}\\s*;`, 'm').test(text))
                problems.push(
                    problem(
                        `tests/modules/${file}`,
                        0,
                        `not declared: add \`mod ${module};\` to tests/modules/${declaring}, or it never runs`,
                    ),
                );
        } else if (name !== 'mod.rs' || parts.length > 0) {
            problems.push(
                problem(`tests/modules/${file}`, 0, `${declaring} is missing, so nothing declares this file`),
            );
        }
    }
    return problems;
}

/** The folders of a path under tests/modules must walk the module tree: a module, then `modules/<module>`, and so on. */
function modulePathProblem(root, folders) {
    let backend = 'src/modules';
    let expectModule = true;
    for (const folder of folders) {
        if (expectModule) {
            backend = `${backend}/${folder}`;
            if (!existsSync(join(root, backend))) return `no module at ${backend}`;
            expectModule = false;
        } else if (folder === 'modules') {
            backend = `${backend}/modules`;
            expectModule = true;
        } else return `\`${folder}\` is not a module of ${backend}`;
    }
    return expectModule && folders.length > 0 ? `${backend} is not a module` : null;
}

/** Every page the app has, from the generated page lists of every module, nested ones included: `car/Index` is the page `Index` of module `car`. */
function pagesOf(root) {
    const pages = [];
    const visit = (dir, modulePath) => {
        const generated = join(root, dir, 'generated/pages.ts');
        if (existsSync(generated))
            for (const match of readFileSync(generated, 'utf8').matchAll(/^\s*'([^']+)\/([^'/]+)':\s*\w+;/gm))
                pages.push({ module: modulePath, page: match[2], component: `${match[1]}/${match[2]}` });
        const nested = join(root, dir, 'modules');
        if (existsSync(nested))
            for (const entry of readdirSync(nested).sort())
                if (statSync(join(nested, entry)).isDirectory())
                    visit(`${dir}/modules/${entry}`, `${modulePath}/modules/${entry}`);
    };
    const base = 'resources/js/domain-components/modules';
    if (!existsSync(join(root, base))) return pages;
    for (const module of readdirSync(join(root, base)).sort())
        if (statSync(join(root, base, module)).isDirectory()) visit(`${base}/${module}`, module);
    return pages;
}

/** What a spec may not do: reach into the page's HTML. It acts through page objects, which hold every selector. */
const HTML_IN_A_TEST =
    /\b(?:page|expect\(page\))\.(?:locator|getBy\w+|click|fill|type|press|check|selectOption|goto|evaluate|waitFor\w*|toHaveURL)\b|\bexpect\(page\)/;

/**
 * Playwright specs. The tests of one page sit in that page's folder, `tests/modules/<module>/browser/pages/<Page>/`
 * (`pages/` is not `modules/`, so a page folder is never taken for a nested module); a user flow, a click-through
 * across pages, is `tests/browser/<flow>.spec.ts`. Every page the app has needs a smoke test, and a spec acts only
 * through page objects.
 */
function browserTests(root) {
    const problems = [];
    const specs = [];
    const visit = (dir) => {
        for (const entry of readdirSync(join(root, dir)).sort()) {
            const path = `${dir}/${entry}`;
            if (statSync(join(root, path)).isDirectory()) visit(path);
            else if (entry.endsWith('.spec.ts')) specs.push(path);
        }
    };
    if (existsSync(join(root, 'tests'))) visit('tests');
    for (const spec of specs) {
        const parts = spec.split('/').slice(1);
        const name = parts.pop();
        const isFlow = parts.length === 1 && parts[0] === 'browser';
        const text = readFileSync(join(root, spec), 'utf8');
        const lines = text.split('\n');
        lines.forEach((line, index) => {
            if (HTML_IN_A_TEST.test(line) && !/^\s*\/\//.test(line))
                problems.push(
                    problem(
                        spec,
                        index + 1,
                        'a test reaches into the page: act and assert through the page object, which holds every selector',
                    ),
                );
        });
        if (isFlow) continue;
        const pagesAt = parts.lastIndexOf('pages');
        const inPageFolder =
            parts[0] === 'modules' && pagesAt > 1 && parts[pagesAt - 1] === 'browser' && parts.length === pagesAt + 2;
        if (!inPageFolder) {
            problems.push(
                problem(
                    spec,
                    0,
                    `a browser test at no place the layout allows: a page's tests are tests/modules/<module>/browser/pages/<Page>/${name}, a user flow is tests/browser/${name}`,
                ),
            );
            continue;
        }
        const reason = modulePathProblem(root, parts.slice(1, pagesAt - 1));
        if (reason || pagesAt === 1)
            problems.push(
                problem(spec, 0, `a page test of a module that does not exist (${reason ?? 'no module folder'})`),
            );
    }
    // Every page has a smoke test that asserts there were no JavaScript errors.
    for (const { module, page, component } of pagesOf(root)) {
        const smoke = `tests/modules/${module}/browser/pages/${page}/smoke.spec.ts`;
        if (!existsSync(join(root, smoke)))
            problems.push(
                problem(
                    smoke,
                    0,
                    `the page ${component} has no smoke test: add ${smoke}, which loads the page with data it builds itself and asserts no JavaScript errors`,
                ),
            );
        else if (!/assertNoJavaScriptErrors/.test(readFileSync(join(root, smoke), 'utf8')))
            problems.push(
                problem(
                    smoke,
                    0,
                    `the smoke test of ${component} never asserts that the page raised no JavaScript errors (assertNoJavaScriptErrors)`,
                ),
            );
    }
    return problems;
}
