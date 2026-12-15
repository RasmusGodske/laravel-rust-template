import { describe, it, expect } from 'vitest';
import {
    bulkLabel,
    countActiveFilters,
    countActiveRefinements,
    countLabel,
    directoryView,
    emptyStateCopy,
    lastPageOf,
    mergeCopy,
    rangeSummary,
    selectedView,
    trackAdded,
    type TransferListResult,
} from './transferListLogic';

interface Row {
    id: number;
    name: string;
}

const row = (id: number, name: string): Row => ({ id, name });
const nameOf = (r: Row) => r.name;
const result = (rows: Row[], total = rows.length): TransferListResult<Row> => ({
    rows,
    total,
    scopeTotal: total,
    loading: false,
    error: null,
});
const set = (...ids: number[]) => new Set(ids);

describe('filter bookkeeping', () => {
    it('counts only filters with a value, whatever their shape', () => {
        expect(countActiveFilters({ teamIds: [], roles: [3], statuses: ['active'], flag: false, text: '', none: null })).toBe(2);
        expect(countActiveFilters({})).toBe(0);
    });

    it('counts a non-blank search as one refinement', () => {
        expect(countActiveRefinements('  ', { roles: [1] })).toBe(1);
        expect(countActiveRefinements('ann', { roles: [1] })).toBe(2);
    });

    it('never has fewer than one page', () => {
        expect(lastPageOf(0, 8)).toBe(1);
        expect(lastPageOf(17, 8)).toBe(3);
    });

    it('ranges over the rows on screen', () => {
        expect(rangeSummary(2, 8, 8, 18)).toBe('9–16 of 18');
        expect(rangeSummary(3, 8, 2, 18)).toBe('17–18 of 18');
        expect(rangeSummary(1, 8, 0, 0)).toBeNull();
    });
});

describe('directoryView', () => {
    it('hides rows chosen since the response was requested and counts them off', () => {
        const view = directoryView({
            result: result([row(1, 'A'), row(2, 'B'), row(3, 'C')], 10),
            value: set(9, 2),
            snapshot: set(9),
            filtered: false,
        });
        expect(view.rows.map(r => r.id)).toEqual([1, 3]);
        expect(view.total).toBe(9);
    });

    it('does not count rows that were already excluded when requested', () => {
        const view = directoryView({ result: result([row(1, 'A')], 5), value: set(9), snapshot: set(9), filtered: false });
        expect(view.total).toBe(5);
    });

    it('counts a removed row back in when nothing is filtered, but not when something is', () => {
        const input = { result: result([row(1, 'A')], 5), value: set(), snapshot: set(9) };
        expect(directoryView({ ...input, filtered: false }).total).toBe(6);
        expect(directoryView({ ...input, filtered: true }).total).toBe(5);
    });

    it('never goes below zero', () => {
        const view = directoryView({ result: result([], 1), value: set(1, 2, 3), snapshot: set(), filtered: false });
        expect(view.total).toBe(0);
    });
});

describe('selectedView', () => {
    const cache = new Map([row(1, 'Zed'), row(2, 'Amy'), row(3, 'Mia'), row(4, 'Bob')].map(r => [r.id, r]));
    const base = { page: 1, pageSize: 8, filtered: false, nameOf, cache };

    it('drops removed rows and counts them off', () => {
        const view = selectedView({
            ...base,
            result: result([row(1, 'Zed'), row(4, 'Bob')], 2),
            value: set(4),
            snapshot: set(1, 4),
            pinIds: set(),
        });
        expect(view.rows.map(r => r.id)).toEqual([4]);
        expect(view.total).toBe(1);
    });

    it('puts newly added rows on top, sorted by name, before the response arrives', () => {
        const view = selectedView({
            ...base,
            result: result([row(4, 'Bob')], 1),
            value: set(4, 1, 2, 3),
            snapshot: set(4),
            pinIds: set(1, 2, 3),
        });
        expect(view.rows.map(r => r.name)).toEqual(['Amy', 'Mia', 'Zed', 'Bob']);
        expect(view.total).toBe(4);
    });

    it('shows the same order once the response lands', () => {
        const optimistic = selectedView({
            ...base,
            result: result([row(4, 'Bob')], 1),
            value: set(4, 1, 2, 3),
            snapshot: set(4),
            pinIds: set(1, 2, 3),
        });
        const landed = selectedView({
            ...base,
            result: result([row(2, 'Amy'), row(3, 'Mia'), row(1, 'Zed'), row(4, 'Bob')], 4),
            value: set(4, 1, 2, 3),
            snapshot: set(4, 1, 2, 3),
            pinIds: set(1, 2, 3),
        });
        expect(landed.rows).toEqual(optimistic.rows);
        expect(landed.total).toBe(optimistic.total);
    });

    it('keeps the pinned rows even when a stale response lands', () => {
        const view = selectedView({
            ...base,
            result: result([row(2, 'Amy'), row(4, 'Bob')], 2),
            value: set(4, 1, 2, 3),
            snapshot: set(4, 2),
            pinIds: set(1, 2, 3),
        });
        expect(view.rows.map(r => r.name)).toEqual(['Amy', 'Mia', 'Zed', 'Bob']);
    });

    it('cuts the page at the page size', () => {
        const view = selectedView({
            ...base,
            pageSize: 2,
            result: result([row(4, 'Bob')], 1),
            value: set(4, 1, 2),
            snapshot: set(4),
            pinIds: set(1, 2),
        });
        expect(view.rows.map(r => r.name)).toEqual(['Amy', 'Zed']);
    });

    it('waits for the response when a pinned row has never been seen', () => {
        const view = selectedView({
            ...base,
            result: result([row(4, 'Bob')], 1),
            value: set(4, 99),
            snapshot: set(4),
            pinIds: set(99),
        });
        expect(view.rows.map(r => r.id)).toEqual([4]);
        expect(view.total).toBe(2);
    });

    it('is not blocked by earlier pinned rows the panel has not loaded', () => {
        const view = selectedView({
            ...base,
            result: result([row(4, 'Bob')], 2),
            value: set(4, 1, 77),
            snapshot: set(4, 77),
            pinIds: set(1, 77),
        });
        expect(view.rows.map(r => r.name)).toEqual(['Zed', 'Bob']);
    });

    it('leaves out a new row that sorts after the last earlier pinned row shown while more are on later pages', () => {
        const view = selectedView({
            ...base,
            result: result([row(2, 'Amy'), row(4, 'Bob')], 3),
            value: set(2, 4, 77, 1),
            snapshot: set(2, 4, 77),
            pinIds: set(2, 77, 1),
        });
        expect(view.rows.map(r => r.name)).toEqual(['Amy', 'Bob']);
    });

    it('does not inject rows past the first page or under a filter, which an added row might not match', () => {
        const input = {
            ...base,
            result: result([row(4, 'Bob')], 5),
            value: set(4, 1),
            snapshot: set(4),
            pinIds: set(1),
        };
        expect(selectedView({ ...input, page: 2 }).rows.map(r => r.id)).toEqual([4]);
        const filtered = selectedView({ ...input, filtered: true });
        expect(filtered.rows.map(r => r.id)).toEqual([4]);
        expect(filtered.total).toBe(5);
    });
});

describe('panel wording', () => {
    const noun = { one: 'person', many: 'people' };

    it('counts what the person is looking at', () => {
        expect(countLabel({ side: 'directory', filtered: false, firstLoad: true, total: 0, noun })).toBe('Searching…');
        expect(countLabel({ side: 'directory', filtered: false, firstLoad: false, total: 24, noun })).toBe('24 available');
        expect(countLabel({ side: 'directory', filtered: true, firstLoad: false, total: 6, noun })).toBe('6 matching');
        expect(countLabel({ side: 'selected', filtered: false, firstLoad: true, total: 0, noun })).toBe('0 people');
        expect(countLabel({ side: 'selected', filtered: false, firstLoad: false, total: 1, noun })).toBe('1 person');
        expect(countLabel({ side: 'selected', filtered: true, firstLoad: false, total: 3, noun })).toBe('3 matching');
    });

    it('labels the bulk buttons', () => {
        expect(bulkLabel('directory', false, 24)).toBe('Add all 24');
        expect(bulkLabel('directory', true, 6)).toBe('Add 6 matching');
        expect(bulkLabel('selected', false, 4)).toBe('Remove all');
        expect(bulkLabel('selected', true, 2)).toBe('Remove 2 matching');
    });

    it('picks the empty state that explains why the panel is empty', () => {
        const copy = mergeCopy({ allAddedTitle: 'Everyone has been added' });
        expect(emptyStateCopy('directory', false, 0, copy)?.title).toBe('Everyone has been added');
        expect(emptyStateCopy('selected', false, 0, copy)?.title).toBe('Nothing selected yet');
        expect(emptyStateCopy('selected', true, 0, copy)?.title).toBe('No matches');
        expect(emptyStateCopy('selected', false, 3, copy)).toBeNull();
    });

    it('keeps the default for copy the page leaves undefined', () => {
        expect(mergeCopy({ allAddedTitle: undefined }).allAddedTitle).toBe('Everything has been added');
    });
});

describe('trackAdded', () => {
    it('adds new ids and forgets dropped ones', () => {
        expect([...trackAdded(new Set([9]), [1, 9], [1, 2, 3])].sort()).toEqual([2, 3]);
    });
});
