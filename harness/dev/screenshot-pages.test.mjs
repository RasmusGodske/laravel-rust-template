import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { PAGES, VIEWPORTS } from './screenshot-pages.mjs';

const ROOT = new URL('../../', import.meta.url).pathname;

/** The folders every page has for its smoke test: `tests/modules/**\/browser/pages/<Page>/`. */
function pageFolders(directory = join(ROOT, 'tests/modules'), inPages = false) {
    const found = [];
    for (const entry of readdirSync(directory)) {
        const path = join(directory, entry);
        if (!statSync(path).isDirectory()) continue;
        if (inPages) found.push(entry);
        else found.push(...pageFolders(path, entry === 'pages' && directory.endsWith('browser')));
    }
    return found;
}

test('every page of the app has a screenshot entry, and every entry names a page', () => {
    // Two modules may each have an `Index` or a `Show` page: the entries name a page folder, not a module's page, so each name counts once.
    const pages = [...new Set(pageFolders())].sort();
    const covered = [...new Set(PAGES.map((entry) => entry.page))].sort();
    assert.deepEqual(
        covered,
        pages,
        'a page folder without an entry in screenshot-pages.mjs, or an entry without a page',
    );
});

test('an entry has a unique name, a viewer and a way to open it', () => {
    assert.equal(new Set(PAGES.map((entry) => entry.name)).size, PAGES.length);
    for (const entry of PAGES) {
        assert.ok(['admin', 'guest'].includes(entry.as), entry.name);
        assert.ok(Boolean(entry.path) !== Boolean(entry.open), `${entry.name} has a path or an open, not both`);
    }
});

test('every page is shown on a desktop and on a phone', () => {
    assert.deepEqual(
        VIEWPORTS.map((view) => view.name),
        ['desktop', 'mobile'],
    );
});
