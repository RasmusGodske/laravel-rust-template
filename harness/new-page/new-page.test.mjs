import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { namesFor, wordsOf } from './names.mjs';

const BIN = join(dirname(fileURLToPath(import.meta.url)), 'bin.mjs');

test('the names of a page in a module, and of one in a nested module', () => {
    const top = namesFor({ module: 'car', name: 'monthly report' });
    assert.equal(top.pascal, 'MonthlyReport');
    assert.equal(top.address, 'monthly-report');
    assert.equal(top.pageId, 'car/MonthlyReport');
    assert.equal(top.typeName, 'CarMonthlyReport');
    assert.equal(top.keyPrefix, 'car-monthly-report');
    assert.equal(top.title, 'Monthly report');
    const nested = namesFor({ module: 'identity/user', name: 'Summary', path: 'people-summary' });
    assert.equal(nested.moduleDir, 'src/modules/identity/modules/user');
    assert.equal(nested.crateModule, 'crate::modules::identity::modules::user');
    assert.equal(nested.pageId, 'identity/user/Summary');
    assert.equal(nested.typeName, 'IdentityUserSummary');
    assert.equal(nested.address, 'people-summary');
    assert.equal(nested.connectedDir, 'resources/js/connected-components/modules/identity/modules/user');
    assert.throws(() => wordsOf('7up'), /is not a name/);
});

/** A small repository with just the places the command reads and changes. */
function skeleton() {
    const root = mkdtempSync(join(tmpdir(), 'new-page-'));
    const write = (path, text) => {
        mkdirSync(dirname(join(root, path)), { recursive: true });
        writeFileSync(join(root, path), text);
    };
    write('src/modules/thing/mod.rs', 'mod data;\npub mod public;\n');
    write('src/modules/thing/handlers/web/mod.rs', 'mod index;\npub use index::index;\n');
    write('src/modules/thing/public/mod.rs', 'pub mod handlers {}\n');
    write('src/modules/thing/translations/en.ftl', 'thing-index-things = Things\n');
    write('src/modules/thing/translations/da.ftl', 'thing-index-things = Ting\n');
    write('tests/modules/thing/mod.rs', 'mod pages;\n');
    write(
        'src/routes/web/app/mod.rs',
        'mod mcp_authorization;\n\npub fn routes(route: &mut Router) {\n    route.prefix("/things").group(things::routes);\n}\n',
    );
    write(
        'harness/dev/screenshot-pages.mjs',
        'export const PAGES = [\n    { page: "Index", name: "things", as: "admin", path: "/app/things" },\n];\n',
    );
    return root;
}

const run = (root, ...args) => spawnSync('node', [BIN, ...args, '--root', root, '--no-finish'], { encoding: 'utf8' });

test('a page is added with every piece and every registration, and a second one of the same name is refused', () => {
    const root = skeleton();
    const done = run(root, 'thing', 'summary');
    assert.equal(done.status, 0, done.stderr);
    for (const path of [
        'src/modules/thing/handlers/web/summary.rs',
        'src/modules/thing/data_views/thing_summary_data_view.rs',
        'src/modules/thing/views/thing_summary_view_data.rs',
        'src/routes/web/app/summary.rs',
        'resources/js/domain-components/modules/thing/pages/SummaryPurePage/SummaryPurePage.vue',
        'resources/js/domain-components/modules/thing/pages/SummaryPurePage/SummaryPurePage.fixtures.ts',
        'resources/js/domain-components/modules/thing/pages/SummaryPurePage/SummaryPurePage.test.ts',
        'resources/js/domain-components/modules/thing/pages/SummaryPurePage/index.ts',
        'resources/js/connected-components/modules/thing/Summary.vue',
        'tests/modules/thing/summary_page.rs',
        'tests/modules/thing/browser/pages/Summary/SummaryPage.ts',
        'tests/modules/thing/browser/pages/Summary/smoke.spec.ts',
    ])
        assert.ok(existsSync(join(root, path)), path);
    const text = (path) => readFileSync(join(root, path), 'utf8');
    assert.match(text('src/modules/thing/handlers/web/mod.rs'), /mod summary;\npub use summary::summary;/);
    assert.match(text('src/modules/thing/mod.rs'), /mod data_views;/);
    assert.match(text('src/modules/thing/mod.rs'), /mod views;/);
    assert.match(text('src/routes/web/app/mod.rs'), /mod summary;/);
    assert.match(text('src/routes/web/app/mod.rs'), /route\.prefix\("\/summary"\)\.group\(summary::routes\);/);
    assert.match(text('src/modules/thing/translations/en.ftl'), /^thing-summary-title = Summary$/m);
    assert.match(text('src/modules/thing/translations/da.ftl'), /^thing-summary-title = Summary$/m);
    assert.match(text('tests/modules/thing/mod.rs'), /mod summary_page;/);
    assert.match(text('harness/dev/screenshot-pages.mjs'), /page: 'Summary', name: 'thing-summary'/);
    assert.match(text('src/modules/thing/views/thing_summary_view_data.rs'), /#\[page\("thing\/Summary"\)\]/);

    const again = run(root, 'thing', 'summary');
    assert.notEqual(again.status, 0);
    assert.match(again.stderr, /the page exists already/);
});

test('a module that is not there, or has no web handlers, is said plainly', () => {
    const root = skeleton();
    assert.match(run(root, 'nothing', 'summary').stderr, /there is no module/);
    const empty = mkdtempSync(join(tmpdir(), 'new-page-'));
    mkdirSync(join(empty, 'src/modules/bare'), { recursive: true });
    writeFileSync(join(empty, 'src/modules/bare/mod.rs'), '');
    assert.match(run(empty, 'bare', 'summary').stderr, /has no web handlers yet/);
});

test('the Danish title is written when given', () => {
    const root = skeleton();
    assert.equal(run(root, 'thing', 'monthly report', '--da', 'Månedsrapport').status, 0);
    assert.match(
        readFileSync(join(root, 'src/modules/thing/translations/da.ftl'), 'utf8'),
        /^thing-monthly-report-title = Månedsrapport$/m,
    );
});
