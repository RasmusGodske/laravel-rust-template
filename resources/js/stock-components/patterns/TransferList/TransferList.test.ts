import '@/stock-components/testing/holdWeakRefs';
import { describe, it, expect } from 'vitest';
import { makePeople, renderTransferList } from './TransferList.harness';

describe('TransferList', () => {
    describe('first queries', () => {
        it('each panel asks for its first page on mount, scoped to the current value', async () => {
            const t = await renderTransferList({ value: [1, 2] });

            expect(t.queries('directory')).toEqual([{ search: null, page: 1, perPage: 8, excludeIds: [1, 2] }]);
            expect(t.queries('selected')).toEqual([{ search: null, page: 1, perPage: 8, ids: [1, 2], pinIds: [] }]);
        });

        it('shows the directory without the chosen rows, and counts both sides', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1, 2] });

            expect(t.names('directory')).toEqual([
                'Person 03',
                'Person 04',
                'Person 05',
                'Person 06',
                'Person 07',
                'Person 08',
                'Person 09',
                'Person 10',
            ]);
            expect(t.names('selected')).toEqual(['Person 01', 'Person 02']);
            expect(t.countText('directory')).toBe('10 available');
            expect(t.countText('selected')).toBe('2 people');
            expect(t.footerText('directory')).toBe('1–8 of 10');
        });

        it('uses the singular noun for exactly one', async () => {
            const t = await renderTransferList({ value: [1] });
            expect(t.countText('selected')).toBe('1 person');
        });
    });

    describe('moves are instant', () => {
        it('adding a row updates the value and moves the row before any response lands', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1], deferResponses: true });
            await t.respond();

            await t.add('Person 05');

            expect(t.value()).toEqual([1, 5]);
            expect(t.names('directory')).not.toContain('Person 05');
            expect(t.names('selected')).toEqual(['Person 05', 'Person 01']);
            expect(t.countText('directory')).toBe('10 available');
            expect(t.countText('selected')).toBe('2 people');
        });

        it('counts a removed row back into the directory at once when nothing is filtered', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1, 2], deferResponses: true });
            await t.respond();
            expect(t.countText('directory')).toBe('10 available');

            await t.remove('Person 02');

            expect(t.countText('directory')).toBe('11 available');
        });

        it('removing a row updates the value and drops the row from selected at once', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1, 2], deferResponses: true });
            await t.respond();

            await t.remove('Person 02');

            expect(t.value()).toEqual([1]);
            expect(t.names('selected')).toEqual(['Person 01']);
            expect(t.countText('selected')).toBe('1 person');
        });

        it('refetches both panels after a move with the new value', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1] });

            await t.add('Person 05');

            expect(t.queries('directory').at(-1)).toMatchObject({ excludeIds: [1, 5], page: 1 });
            expect(t.queries('selected').at(-1)).toMatchObject({ ids: [1, 5], pinIds: [5] });
        });

        it("refetches once the page has resolved a bulk add and set the value, as the bulk button's own event", async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1], resolvedMatchingIds: [2, 3] });

            await t.clickBulk('directory');

            expect(t.queries('selected').at(-1)).toMatchObject({ ids: [1, 2, 3] });
            expect(t.names('selected')).toEqual(['Person 02', 'Person 03', 'Person 01']);
        });

        it('refetches both panels once when a person adds a row, from the add itself', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1] });
            const asked = { directory: t.queries('directory').length, selected: t.queries('selected').length };

            await t.add('Person 02');

            expect(t.queries('directory')).toHaveLength(asked.directory + 1);
            expect(t.queries('selected')).toHaveLength(asked.selected + 1);
            expect(t.queries('selected').at(-1)).toMatchObject({ ids: [1, 2] });
        });

        it('does not refetch because the value changed: only the event that changed it does', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1] });
            const asked = t.queries('selected').length;

            await t.setValue([1, 2, 3]);

            expect(t.queries('selected')).toHaveLength(asked);
        });

        it('starts no request when a v-model change alone empties the last page: only a handler steps back and refetches', async () => {
            const t = await renderTransferList({ all: makePeople(9), value: [1, 2, 3, 4, 5], pageSize: 4 });
            await t.nextPage('selected');
            expect(t.names('selected')).toEqual(['Person 05']);
            const asked = { directory: t.queries('directory').length, selected: t.queries('selected').length };

            await t.setValue([1, 2, 3, 4]);

            expect(t.queries('directory')).toHaveLength(asked.directory);
            expect(t.queries('selected')).toHaveLength(asked.selected);
        });

        it('keeps the new rows in the order the server will return, even after three quick adds', async () => {
            const people = [
                { id: 1, name: 'Zed', role: 0 },
                { id: 2, name: 'Mia', role: 0 },
                { id: 3, name: 'Amy', role: 0 },
                { id: 4, name: 'Bob', role: 0 },
                { id: 5, name: 'Cat', role: 0 },
            ];
            const t = await renderTransferList({ all: people, value: [5], deferResponses: true });
            await t.respond();

            await t.add('Zed');
            await t.add('Mia');
            await t.add('Amy');
            const optimistic = t.names('selected');
            expect(optimistic).toEqual(['Amy', 'Mia', 'Zed', 'Cat']);

            await t.respond();

            expect(t.names('selected')).toEqual(optimistic);
            expect(t.names('directory')).toEqual(['Bob']);
        });

        it('still shows a single add at once after a bulk add pinned rows the panel never loaded', async () => {
            const t = await renderTransferList({
                all: makePeople(20),
                value: [1],
                pageSize: 4,
                deferResponses: true,
                resolvedMatchingIds: [10, 11, 12, 13, 14, 15, 16],
            });
            await t.respond();
            await t.clickBulk('directory');
            await t.respond();
            expect(t.names('selected')[0]).toBe('Person 10');

            await t.add('Person 05');

            expect(t.names('selected')[0]).toBe('Person 05');
            expect(t.countText('selected')).toBe('9 people');
        });

        it('keeps earlier new rows in the pinned group when a response lands between two adds', async () => {
            const t = await renderTransferList({ all: makePeople(20), value: [1], deferResponses: true });
            await t.respond();

            await t.add('Person 09');
            await t.respond();
            await t.add('Person 05');

            expect(t.names('selected')).toEqual(['Person 05', 'Person 09', 'Person 01']);
            await t.respond();
            expect(t.names('selected')).toEqual(['Person 05', 'Person 09', 'Person 01']);
        });

        it('keeps the newest rows first among the older ones', async () => {
            const t = await renderTransferList({ all: makePeople(20), value: [1, 2, 3], deferResponses: true });
            await t.respond();

            await t.add('Person 09');
            await t.add('Person 05');

            expect(t.names('selected')).toEqual(['Person 05', 'Person 09', 'Person 01', 'Person 02', 'Person 03']);
        });
    });

    describe('ticked rows', () => {
        it('moves every ticked row at once and clears the ticks', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [] });

            await t.tick('directory', 'Person 02');
            await t.tick('directory', 'Person 04');

            expect(t.selectionBar('directory')?.textContent).toContain('2 selected');
            expect(t.selectionAction('directory')?.textContent?.trim()).toBe('Add 2');

            await t.clickSelectionAction('directory');

            expect(t.value().sort()).toEqual([2, 4]);
            expect(t.selectionBar('directory')).toBeNull();
            expect(t.names('selected')).toEqual(['Person 02', 'Person 04']);
        });

        it('removes ticked rows from selected', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1, 2, 3] });

            await t.tick('selected', 'Person 01');
            await t.tick('selected', 'Person 03');
            expect(t.selectionAction('selected')?.textContent?.trim()).toBe('Remove 2');
            await t.clickSelectionAction('selected');

            expect(t.value()).toEqual([2]);
        });

        it('clears the selection on request', async () => {
            const t = await renderTransferList({ all: makePeople(12) });
            await t.tick('directory', 'Person 02');

            await t.clearSelection('directory');

            expect(t.selectionBar('directory')).toBeNull();
        });

        it('keeps ticks across pages, so ticked rows from two pages move together', async () => {
            const t = await renderTransferList({ all: makePeople(20), pageSize: 4 });
            await t.tick('directory', 'Person 02');
            await t.nextPage('directory');
            await t.tick('directory', 'Person 06');

            expect(t.selectionBar('directory')?.textContent).toContain('2 selected');
            await t.previousPage('directory');
            expect(t.tickedNames('directory')).toEqual(['Person 02']);

            await t.clickSelectionAction('directory');
            expect(t.value().sort()).toEqual([2, 6]);
        });

        it('the header checkbox covers the visible rows only', async () => {
            const t = await renderTransferList({ all: makePeople(20), pageSize: 4 });

            await t.tickAllVisible('directory');

            expect(t.tickedNames('directory')).toEqual(['Person 01', 'Person 02', 'Person 03', 'Person 04']);
            expect(t.selectionBar('directory')?.textContent).toContain('4 selected');
        });

        it('drops a tick when its row moves by its own button', async () => {
            const t = await renderTransferList({ all: makePeople(12) });
            await t.tick('directory', 'Person 02');

            await t.add('Person 02');

            expect(t.selectionBar('directory')).toBeNull();
        });
    });

    describe('without a baseline', () => {
        it('shows no New badges and no removed list', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1, 2] });
            await t.add('Person 05');
            await t.remove('Person 01');

            expect(t.newBadgeNames()).toEqual([]);
            expect(t.removedHeading()).toBeNull();
        });
    });

    describe('with a baseline', () => {
        it('marks rows added since the baseline as New', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1, 2], baseline: [1, 2] });
            expect(t.newBadgeNames()).toEqual([]);

            await t.add('Person 05');

            expect(t.newBadgeNames()).toEqual(['Person 05']);
        });

        it('lists removed baseline rows with undo, struck through', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1, 2, 3], baseline: [1, 2, 3] });

            await t.remove('Person 02');
            await t.remove('Person 03');

            expect(t.removedHeading()).toBe('Removed · 2');
            expect(t.removedNames()).toEqual(['Person 02', 'Person 03']);

            await t.undo('Person 02');

            expect(t.value().sort()).toEqual([1, 2]);
            expect(t.removedNames()).toEqual(['Person 03']);
            expect(t.newBadgeNames()).toEqual([]);
        });

        it('undoes everything at once', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1, 2, 3], baseline: [1, 2, 3] });
            await t.remove('Person 02');
            await t.remove('Person 03');

            await t.undoAll();

            expect(t.value().sort()).toEqual([1, 2, 3]);
            expect(t.removedHeading()).toBeNull();
        });

        it('does not list a removed row that was only added since the baseline', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1], baseline: [1] });
            await t.add('Person 05');

            await t.remove('Person 05');

            expect(t.removedHeading()).toBeNull();
        });

        it('shows the first twelve removed rows and counts the rest', async () => {
            const people = makePeople(20);
            const ids = people.map(p => p.id);
            const t = await renderTransferList({ all: people, value: ids, baseline: ids, pageSize: 20 });

            await t.clickBulk('selected');

            expect(t.removedHeading()).toBe('Removed · 20');
            expect(t.removedNames()).toHaveLength(12);
            expect(t.removedOverflow()).toBe('+8 more');
        });
    });

    describe('page clamp', () => {
        it('steps back to the last page when a page empties', async () => {
            const t = await renderTransferList({ all: makePeople(9), value: [], pageSize: 4 });
            await t.nextPage('directory');
            await t.nextPage('directory');
            expect(t.names('directory')).toEqual(['Person 09']);

            await t.add('Person 09');

            expect(t.queries('directory').at(-1)).toMatchObject({ page: 2 });
            expect(t.names('directory')).toEqual(['Person 05', 'Person 06', 'Person 07', 'Person 08']);
        });

        it('steps back to page 1 and refetches once when the last row on page 2 is removed through its button', async () => {
            const t = await renderTransferList({ all: makePeople(9), value: [1, 2, 3, 4, 5], pageSize: 4 });
            await t.nextPage('selected');
            expect(t.names('selected')).toEqual(['Person 05']);
            const asked = t.queries('selected').length;

            await t.remove('Person 05');

            expect(t.queries('selected')).toHaveLength(asked + 1);
            expect(t.queries('selected').at(-1)).toMatchObject({ page: 1, ids: [1, 2, 3, 4] });
        });
    });

    describe('isSelectable', () => {
        it('disables + and offers no checkbox for rows that cannot be chosen', async () => {
            const t = await renderTransferList({ all: makePeople(5), isSelectable: person => person.id !== 2 });

            expect(t.hasCheckbox('directory', 'Person 02')).toBe(false);
            expect(t.hasCheckbox('directory', 'Person 03')).toBe(true);
            expect(t.addButton('Person 02')?.hasAttribute('disabled')).toBe(true);
            expect(t.addButton('Person 03')?.hasAttribute('disabled')).toBe(false);
        });
    });

    describe('bulk buttons', () => {
        it('add everything when nothing is filtered', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1] });
            expect(t.bulkButton('directory')?.textContent?.trim()).toBe('Add all 11');

            await t.clickBulk('directory');

            expect(t.addMatchingEvents()).toEqual([{ search: null, excludeIds: [1] }]);
        });

        it('remove everything locally when nothing is filtered', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1, 2] });
            expect(t.bulkButton('selected')?.textContent?.trim()).toBe('Remove all');

            await t.clickBulk('selected');

            expect(t.value()).toEqual([]);
            expect(t.removeMatchingEvents()).toEqual([]);
        });

        it('hand add-matching to the page when filtered', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1] });
            await t.applyRoleFilter('directory');
            expect(t.bulkButton('directory')?.textContent?.trim()).toBe('Add 6 matching');
            expect(t.countText('directory')).toBe('6 matching');

            await t.clickBulk('directory');

            expect(t.addMatchingEvents()).toEqual([{ search: null, roles: [1], excludeIds: [1] }]);
            expect(t.value()).toEqual([1]);
        });

        it('hand remove-matching to the page when filtered', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1, 2, 4] });
            await t.applyRoleFilter('selected');
            expect(t.bulkButton('selected')?.textContent?.trim()).toBe('Remove 2 matching');

            await t.clickBulk('selected');

            expect(t.removeMatchingEvents()).toEqual([{ search: null, roles: [1], ids: [1, 2, 4] }]);
            expect(t.value()).toEqual([1, 2, 4]);
        });

        it('are disabled while the page is busy', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1] });

            await t.setBusy(true);

            expect(t.bulkButton('directory')?.hasAttribute('disabled')).toBe(true);
            expect(t.bulkButton('selected')?.hasAttribute('disabled')).toBe(true);
        });

        it('are disabled when there is nothing to move', async () => {
            const t = await renderTransferList({ all: makePeople(2), value: [1, 2] });

            expect(t.bulkButton('directory')?.hasAttribute('disabled')).toBe(true);
        });

        it('stay enabled during a refetch caused by a move', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1], deferResponses: true });
            await t.respond();

            await t.add('Person 05');

            expect(t.bulkButton('directory')?.hasAttribute('disabled')).toBe(false);
            expect(t.bulkButton('selected')?.hasAttribute('disabled')).toBe(false);
        });

        it('are disabled on the first load and on an error', async () => {
            const loading = { rows: [], total: 0, scopeTotal: 0, loading: true, error: null };
            const first = await renderTransferList({ manualResults: true, initialDirectory: loading });
            expect(first.bulkButton('directory')?.hasAttribute('disabled')).toBe(true);

            const failed = await renderTransferList({
                manualResults: true,
                initialDirectory: { rows: makePeople(3), total: 3, scopeTotal: 3, loading: false, error: 'Boom' },
            });
            expect(failed.bulkButton('directory')?.hasAttribute('disabled')).toBe(true);
        });
    });

    describe('loading states', () => {
        const loadingNothing = { rows: [], total: 0, scopeTotal: 0, loading: true, error: null };

        it('shows a skeleton and "Searching…" on the first load only', async () => {
            const t = await renderTransferList({ manualResults: true, initialDirectory: loadingNothing, initialSelected: loadingNothing });

            expect(t.countText('directory')).toBe('Searching…');
            expect(t.skeletonRowCount('directory')).toBeGreaterThan(0);

            await t.setResult('directory', { rows: makePeople(3), total: 3, scopeTotal: 3, loading: false, error: null });
            expect(t.countText('directory')).toBe('3 available');
            expect(t.skeletonRowCount('directory')).toBe(3);
        });

        it("treats the composable's empty not-loading start as not yet loaded: skeleton once the first query flips it", async () => {
            const t = await renderTransferList({
                manualResults: true,
                initialDirectory: { rows: [], total: 0, scopeTotal: 0, loading: false, error: null },
            });
            await t.setResult('directory', { rows: [], total: 0, scopeTotal: 0, loading: true, error: null });

            expect(t.countText('directory')).toBe('Searching…');
            expect(t.skeletonRowCount('directory')).toBeGreaterThan(0);
            expect(t.bulkButton('directory')?.hasAttribute('disabled')).toBe(true);

            await t.setResult('directory', { rows: makePeople(3), total: 3, scopeTotal: 3, loading: false, error: null });
            expect(t.countText('directory')).toBe('3 available');
        });

        it('shows the skeleton again when retrying after a failed first load', async () => {
            const t = await renderTransferList({
                manualResults: true,
                initialDirectory: { rows: [], total: 0, scopeTotal: 0, loading: false, error: null },
            });
            await t.setResult('directory', { rows: [], total: 0, scopeTotal: 0, loading: true, error: null });
            await t.setResult('directory', { rows: [], total: 0, scopeTotal: 0, loading: false, error: 'Boom' });
            await t.setResult('directory', { rows: [], total: 0, scopeTotal: 0, loading: true, error: null });

            expect(t.countText('directory')).toBe('Searching…');
            expect(t.skeletonRowCount('directory')).toBeGreaterThan(0);
        });

        it('counts the value on Selected while it first loads', async () => {
            const loading = { rows: [], total: 0, scopeTotal: 0, loading: true, error: null };
            const t = await renderTransferList({ manualResults: true, value: [1, 2, 3], initialDirectory: loading, initialSelected: loading });

            expect(t.countText('selected')).toBe('3 people');
        });

        it('refetches silently after a move: no dimming', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1], deferResponses: true });
            await t.respond();

            await t.add('Person 05');

            expect(t.isDimmed('directory')).toBe(false);
            expect(t.isDimmed('selected')).toBe(false);
            expect(t.skeletonRowCount('directory')).toBe(t.names('directory').length);
        });

        it('dims for a refetch caused by paging, and stops when the response lands', async () => {
            const t = await renderTransferList({ all: makePeople(20), pageSize: 4, deferResponses: true });
            await t.respond();

            await t.nextPage('directory');
            expect(t.isDimmed('directory')).toBe(true);
            expect(t.isDimmed('selected')).toBe(false);

            await t.respond();
            expect(t.isDimmed('directory')).toBe(false);
        });

        it('dims for a refetch caused by a filter', async () => {
            const t = await renderTransferList({ all: makePeople(20), deferResponses: true });
            await t.respond();

            await t.applyRoleFilter('directory');

            expect(t.isDimmed('directory')).toBe(true);
        });

        it('a move that follows a dimmed refetch does not leave the panel dimmed', async () => {
            const t = await renderTransferList({ all: makePeople(20), deferResponses: true });
            await t.respond();
            await t.applyRoleFilter('directory');
            await t.respond();

            await t.add('Person 02');

            expect(t.isDimmed('directory')).toBe(false);
        });
    });

    describe('search and filters', () => {
        it('a search resets that panel to page 1 and leaves the other panel alone', async () => {
            const t = await renderTransferList({ all: makePeople(20), pageSize: 4 });
            await t.nextPage('directory');

            await t.search('directory', 'Person 1');

            expect(t.queries('directory').at(-1)).toMatchObject({ search: 'Person 1', page: 1 });
            expect(t.queries('selected').at(-1)).not.toMatchObject({ search: 'Person 1' });
        });

        it("merges the filters a panel reports into that panel's queries", async () => {
            const t = await renderTransferList({ all: makePeople(20), value: [1, 2, 3, 4], pageSize: 4 });

            await t.applyRoleFilter('selected');

            expect(t.queries('selected').at(-1)).toMatchObject({ roles: [1], page: 1 });
            expect(t.queries('directory').at(-1)).not.toHaveProperty('roles');
        });
    });

    describe('queries', () => {
        it('sends the search trimmed', async () => {
            const t = await renderTransferList({ all: makePeople(20) });

            await t.search('directory', '  Person 1  ');

            expect(t.queries('directory').at(-1)).toMatchObject({ search: 'Person 1' });
        });

        it('does not refetch when the page re-assigns an equal value', async () => {
            const t = await renderTransferList({ all: makePeople(12), value: [1, 2] });
            const before = t.queries('selected').length;

            await t.setValue([1, 2]);

            expect(t.queries('selected')).toHaveLength(before);
        });
    });

    describe('empty and error states', () => {
        it('says everything has been added', async () => {
            const t = await renderTransferList({ all: makePeople(2), value: [1, 2] });
            expect(t.emptyText('directory')).toContain('Everything has been added');
        });

        it('says nothing is selected yet', async () => {
            const t = await renderTransferList({ all: makePeople(2), value: [] });
            expect(t.emptyText('selected')).toContain('Nothing selected yet');
        });

        it('says no one matches when a filter empties a panel', async () => {
            const people = makePeople(4).map(person => ({ ...person, role: 0 }));
            const t = await renderTransferList({ all: people, value: [1] });

            await t.applyRoleFilter('directory');

            expect(t.emptyText('directory')).toContain('No matches');
        });

        it('takes the copy from the page', async () => {
            const t = await renderTransferList({
                all: makePeople(2),
                value: [1, 2],
                copy: { allAddedTitle: 'Everyone has been added' },
            });
            expect(t.emptyText('directory')).toContain('Everyone has been added');
        });

        it('does not step back a page while the panel has an error', async () => {
            const t = await renderTransferList({
                manualResults: true,
                initialDirectory: { rows: makePeople(3), total: 20, scopeTotal: 20, loading: false, error: null },
            });
            await t.nextPage('directory');
            const before = t.queries('directory').length;

            await t.setResult('directory', { rows: [], total: 20, scopeTotal: 20, loading: false, error: 'Boom' });

            expect(t.queries('directory')).toHaveLength(before);
        });

        it('shows a retry when a panel fails with nothing to show, and re-asks the same question', async () => {
            const t = await renderTransferList({
                manualResults: true,
                initialDirectory: { rows: [], total: 0, scopeTotal: 0, loading: false, error: 'The server did not answer.' },
            });
            expect(t.hasError('directory')).toBe(true);
            const before = t.queries('directory').length;

            await t.tryAgain('directory');

            expect(t.queries('directory')).toHaveLength(before + 1);
            expect(t.queries('directory').at(-1)).toEqual(t.queries('directory')[0]);
        });
    });
});
