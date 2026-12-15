import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TimelinePeriod } from '@/stock-components/lib/timeline';
import { renderPeriodGrid } from './PeriodGrid.harness';
import type { PeriodGridChange, PeriodGridParsedValue } from './periodGridEditing';
import type { PeriodGridRow } from './periodGridLayout';

/**
 * PeriodGrid editing — every gesture and state, from props and the
 * `v-model:changes` they produce: click, drag, shift-click, double-click, the
 * edge handles, Enter on a cell, the several-values editor, diff-based changes,
 * the marks, stepping, Before / After, Discard, Review & save, Copy link, and
 * read-only. Geometry (which bucket a pixel is in, how a handle moves a range)
 * is asserted in `periodGridEditing.test.ts` (the pure decisions).
 */

const TODAY = '2026-10-06';

type GridValue = number | string;

const p = (first_day: string | null, last_day: string | null, value: GridValue): TimelinePeriod<GridValue> => ({
    first_day,
    last_day,
    value,
});

const bonus: PeriodGridRow<GridValue> = {
    key: 'monthly_hours_target',
    label: 'Monthly hours target',
    recurrence: 'monthly',
    input: 'number',
    periods: [p(null, '2026-04-14', 6000), p('2026-04-15', '2026-06-30', 6500), p('2026-07-01', null, 8000)],
};

const quota: PeriodGridRow<GridValue> = {
    key: 'quarterly_budget',
    label: 'Quarterly budget',
    recurrence: 'quarterly',
    input: 'number',
    periods: [p(null, '2026-06-30', 80000), p('2026-07-01', null, 100000)],
};

const wage: PeriodGridRow<GridValue> = {
    key: 'contract_type',
    label: 'Contract type',
    recurrence: 'quarterly',
    periods: [p('2025-07-01', null, 'Salaried')],
};

const format = (value: GridValue) => (typeof value === 'number' ? value.toLocaleString('da-DK') : value);

/** Danish numbers for number rows ("1.500,5"), anything for text rows. */
const parse = (text: string, row: PeriodGridRow<GridValue>): PeriodGridParsedValue<GridValue> => {
    if (row.input !== 'number') {
        return { ok: true, value: text };
    }

    const value = Number(text.replace(/\./g, '').replace(',', '.'));

    return Number.isNaN(value) ? { ok: false, message: `'${text}' is not a number` } : { ok: true, value };
};

const grid = (overrides: { changes?: PeriodGridChange<GridValue>[]; readonly?: boolean; rows?: PeriodGridRow<GridValue>[] } = {}) =>
    renderPeriodGrid({
        rows: overrides.rows ?? [bonus, quota, wage],
        today: TODAY,
        formatValue: value => format(value),
        parseValue: parse,
        readonly: overrides.readonly,
        changes: overrides.changes,
    });

const change = (rowKey: string, first_day: string | null, last_day: string | null, value: GridValue | null) => ({
    rowKey,
    first_day,
    last_day,
    value,
});

afterEach(() => {
    vi.useRealTimers();
});

describe('the value editor', () => {
    it('opens on a clicked bucket, titled by the row and prefilled with its value', async () => {
        const h = grid();
        await h.clickBucket('Monthly hours target', '2026-08');
        await h.findEditor();

        expect(h.editorTexts()[0]).toBe('Monthly hours target');
        expect(h.valueText()).toBe('8.000');
    });

    it('sets a value over the bucket as one change, leaving the rows as they were', async () => {
        const h = grid();
        await h.clickBucket('Monthly hours target', '2026-08');
        await h.findEditor();
        await h.typeValue('9.500');
        await h.setValue();

        expect(h.changes()).toEqual([change('monthly_hours_target', '2026-08-01', '2026-08-31', 9500)]);
        expect(h.editor()).toBeNull();
        expect(bonus.periods).toHaveLength(3);
        expect(h.cellTexts('Monthly hours target')).toContain('9.500');
    });

    it('sets the value with Enter', async () => {
        const h = grid();
        await h.clickBucket('Quarterly budget', '2027-Q1');
        await h.findEditor();
        await h.typeValue('90.000');
        await h.pressEnterInValue();

        expect(h.changes()).toEqual([change('quarterly_budget', '2027-01-01', '2027-03-31', 90000)]);
    });

    it('never accepts a value the parser rejects', async () => {
        const h = grid();
        await h.clickBucket('Monthly hours target', '2026-08');
        await h.findEditor();
        await h.typeValue('abc');

        expect(h.isSetValueEnabled()).toBe(false);
        expect(h.editorTexts()).toContain("'abc' is not a number");
        await h.pressEnterInValue();
        expect(h.changes()).toEqual([]);

        await h.typeValue('');
        expect(h.isSetValueEnabled()).toBe(false);
    });

    it('is empty on a bucket with no value, with nothing to clear', async () => {
        const h = grid({ rows: [{ ...bonus, periods: [p(null, '2026-03-31', 2500), p('2026-06-01', null, 3000)] }] });
        await h.clickBucket('Monthly hours target', '2026-04');
        await h.findEditor();

        expect(h.valueText()).toBe('');
        expect(h.hasClear()).toBe(false);
    });

    it('clears a bucket to no value', async () => {
        const h = grid();
        await h.clickBucket('Monthly hours target', '2026-08');
        await h.findEditor();
        await h.clear();

        expect(h.changes()).toEqual([change('monthly_hours_target', '2026-08-01', '2026-08-31', null)]);
    });

    it('closes on the close button and on Escape, changing nothing', async () => {
        const h = grid();
        await h.clickBucket('Monthly hours target', '2026-08');
        await h.findEditor();
        await h.closeEditor();
        expect(h.editor()).toBeNull();

        await h.clickBucket('Monthly hours target', '2026-08');
        await h.findEditor();
        await h.pressEscape();
        await vi.waitFor(() => expect(h.editor()).toBeNull());
        expect(h.changes()).toEqual([]);
    });

    it('says what a bucket was once it holds a change', async () => {
        const h = grid({ changes: [change('monthly_hours_target', '2026-08-01', '2026-08-31', 9500)] });
        await h.clickBucket('Monthly hours target', '2026-08');
        await h.findEditor();

        expect(h.editorTexts()).toContain('Was 8.000');
        expect(h.valueText()).toBe('9.500');
    });

    it('warns when the range swallows later values', async () => {
        const h = grid();
        await h.dragAcross('Monthly hours target', '2026-03', '2026-08');
        await h.findEditor();

        expect(h.editorTexts()).toContain('Replaces 2 later values');
    });

    it('opens from the keyboard with Enter or Space on a cell, over the cell', async () => {
        const h = grid();
        await h.pressOnCell('Quarterly budget', '100.000', 'Enter');
        await h.findEditor();
        await h.typeValue('120.000');
        await h.setValue();

        // The cell runs from Q3 2026 to the grid's last year; the editor covers it.
        expect(h.changes()).toEqual([change('quarterly_budget', '2026-07-01', '2027-12-31', 120000)]);

        await h.pressOnCell('Contract type', 'Salaried', ' ');
        expect(await h.findEditor()).not.toBeNull();
    });
});

describe('gestures', () => {
    it('drags across buckets to edit them as one range', async () => {
        const h = grid();
        await h.dragAcross('Monthly hours target', '2026-09', '2026-11');
        await h.findEditor();

        expect(h.valueText()).toBe('8.000');
        await h.typeValue('7.000');
        await h.setValue();
        expect(h.changes()).toEqual([change('monthly_hours_target', '2026-09-01', '2026-11-30', 7000)]);
    });

    it('drags right to left as well', async () => {
        const h = grid();
        await h.dragAcross('Quarterly budget', '2027-Q2', '2026-Q4');
        await h.findEditor();
        await h.typeValue('1');
        await h.setValue();

        expect(h.changes()).toEqual([change('quarterly_budget', '2026-10-01', '2027-06-30', 1)]);
    });

    it('extends the open range with shift-click', async () => {
        const h = grid();
        await h.clickBucket('Monthly hours target', '2026-09');
        await h.findEditor();
        await h.clickBucket('Monthly hours target', '2026-12', { shift: true });
        await h.clickBucket('Monthly hours target', '2026-08', { shift: true });
        await h.typeValue('7.000');
        await h.setValue();

        expect(h.changes()).toEqual([change('monthly_hours_target', '2026-08-01', '2026-12-31', 7000)]);
    });

    it('selects the whole period of a value on double-click', async () => {
        const h = grid();
        await h.doubleClickBucket('Quarterly budget', '2026-Q1');
        await h.findEditor();
        await h.typeValue('85.000');
        await h.setValue();

        // 80.000 has no start, so the whole period keeps no start.
        expect(h.changes()).toEqual([change('quarterly_budget', null, '2026-06-30', 85000)]);
    });

    it('moves an end of the range by dragging its handle', async () => {
        const h = grid();
        await h.clickBucket('Monthly hours target', '2026-09');
        await h.findEditor();
        expect(h.hasHandles()).toBe(true);

        await h.dragHandle('Monthly hours target', 'end', '2026-11');
        await h.dragHandle('Monthly hours target', 'start', '2026-08');
        await h.typeValue('7.000');
        await h.setValue();

        expect(h.changes()).toEqual([change('monthly_hours_target', '2026-08-01', '2026-11-30', 7000)]);
    });

    it('stops a value earlier by dragging its end back', async () => {
        const h = grid();
        await h.doubleClickBucket('Contract type', '2026-Q1');
        await h.findEditor();
        await h.dragHandle('Contract type', 'end', '2026-Q4');
        await h.typeValue('Hourly');
        await h.setValue();

        expect(h.changes()).toEqual([change('contract_type', '2025-07-01', '2026-12-31', 'Hourly')]);
    });
});

describe('a bucket holding several values', () => {
    it('opens the several-values editor with one line per part', async () => {
        const h = grid();
        await h.clickBucket('Monthly hours target', '2026-04');
        await h.findEditor();

        expect(h.editorTexts()[0]).toBe('Monthly hours target · Apr 2026');
        expect(h.parts()).toEqual([
            { label: '1–14 Apr', text: '6.000' },
            { label: '15–30 Apr', text: '6.500' },
        ]);
        expect(h.wholeValues()).toEqual(['6.000', '6.500']);
        expect(h.isApplyEnabled()).toBe(false);
    });

    it('applies the parts that changed', async () => {
        const h = grid();
        await h.clickBucket('Monthly hours target', '2026-04');
        await h.findEditor();
        await h.typePart('15–30 Apr', '7.000');
        expect(h.isApplyEnabled()).toBe(true);
        await h.apply();

        expect(h.changes()).toEqual([change('monthly_hours_target', '2026-04-15', '2026-04-30', 7000)]);
    });

    it('refuses a part that is not a value', async () => {
        const h = grid();
        await h.clickBucket('Monthly hours target', '2026-04');
        await h.findEditor();
        await h.typePart('1–14 Apr', 'x');
        await h.typePart('15–30 Apr', '7.000');

        expect(h.isApplyEnabled()).toBe(false);
        expect(h.editorTexts()).toContain("'x' is not a number");
    });

    it('makes the whole bucket one value', async () => {
        const h = grid();
        await h.clickBucket('Monthly hours target', '2026-04');
        await h.findEditor();
        await h.makeWhole('6.500');

        expect(h.changes()).toEqual([change('monthly_hours_target', '2026-04-01', '2026-04-14', 6500)]);
    });

    it('offers a part with no value as empty', async () => {
        const h = grid({ rows: [{ ...bonus, periods: [p(null, '2026-04-14', 6000)] }] });
        await h.clickBucket('Monthly hours target', '2026-04');
        await h.findEditor();

        expect(h.parts()).toEqual([
            { label: '1–14 Apr', text: '6.000' },
            { label: '15–30 Apr', text: '' },
        ]);
        expect(h.wholeValues()).toEqual(['6.000']);
    });
});

describe('changes', () => {
    it('are the minimal diff: editing a value back removes its change', async () => {
        const h = grid();
        await h.clickBucket('Monthly hours target', '2026-08');
        await h.findEditor();
        await h.typeValue('9.500');
        await h.setValue();
        expect(h.changes()).toHaveLength(1);

        await h.clickBucket('Monthly hours target', '2026-08');
        await h.findEditor();
        await h.typeValue('8.000');
        await h.setValue();
        expect(h.changes()).toEqual([]);
        expect(h.hasChangesBar()).toBe(false);
    });

    it('hand a non-minimal list back minimal', async () => {
        const h = grid({
            changes: [
                change('monthly_hours_target', '2026-08-01', '2026-08-31', 8000),
                change('quarterly_budget', '2027-01-01', '2027-03-31', 1),
                change('quarterly_budget', '2027-04-01', '2027-06-30', 1),
            ],
        });

        await vi.waitFor(() => expect(h.changes()).toEqual([change('quarterly_budget', '2027-01-01', '2027-06-30', 1)]));
    });

    it('show as a count on each changed row and on the changes bar', async () => {
        const h = grid({
            changes: [
                change('monthly_hours_target', '2026-08-01', '2026-08-31', 1),
                change('monthly_hours_target', '2026-10-01', '2026-10-31', 1),
                change('contract_type', '2027-01-01', null, 'Hourly'),
            ],
        });

        expect(h.rowBadge('Monthly hours target')).toBe('2 changes');
        expect(h.rowBadge('Contract type')).toBe('1 change');
        expect(h.rowBadge('Quarterly budget')).toBeNull();
        expect(h.changesBadge()).toBe('3 changes');
    });

    it('add what a changed span was to its hover card', async () => {
        const h = grid({ changes: [change('quarterly_budget', '2027-01-01', null, 90000)] });

        expect(await h.hoverCard('Quarterly budget', '90.000')).toContain('Was 100.000');
    });
});

describe('the changes bar', () => {
    const three = [
        change('monthly_hours_target', '2026-10-01', '2026-10-31', 9000),
        change('quarterly_budget', '2026-01-01', '2026-03-31', 85000),
        change('contract_type', '2027-01-01', null, 'Hourly'),
    ];

    it('shows only once there is a change; until then the page status shows', async () => {
        const h = grid();
        expect(h.hasChangesBar()).toBe(false);
        expect(h.statusText()).toBe('All saved');

        await h.setChanges([three[0]!]);
        expect(h.hasChangesBar()).toBe(true);
        expect(h.statusText()).toBeNull();
    });

    it('steps through the changes in time order, round and round', async () => {
        const h = grid({ changes: three });

        await h.next();
        expect(h.changesBadge()).toBe('Change 1 of 3');
        expect(await h.stepCard()).toEqual(['Quarterly budget', 'Q1 2026', '80.000 → becomes 85.000']);

        await h.next();
        expect(h.changesBadge()).toBe('Change 2 of 3');
        await h.next();
        expect(h.changesBadge()).toBe('Change 3 of 3');
        expect(await h.stepCard()).toEqual(['Contract type', 'From Q1 2027, no end date', 'Salaried → becomes Hourly']);
        await h.next();
        expect(h.changesBadge()).toBe('Change 1 of 3');
        await h.previous();
        expect(h.changesBadge()).toBe('Change 3 of 3');
    });

    it('starts stepping backwards from the last change', async () => {
        const h = grid({ changes: three });
        await h.previous();

        expect(h.changesBadge()).toBe('Change 3 of 3');
    });

    it('shows the saved values under Before, with nothing to edit, and the edited ones under After', async () => {
        const h = grid({ changes: [three[0]!] });
        expect(h.shown()).toBe('After');
        expect(h.cellTexts('Monthly hours target')).toContain('9.000');

        await h.show('Before');
        expect(h.cellTexts('Monthly hours target')).not.toContain('9.000');
        expect(await h.hoverCard('Monthly hours target', '8.000')).toContain('Will be 9.000');
        await h.clickBucket('Monthly hours target', '2026-08');
        expect(h.editor()).toBeNull();

        await h.show('After');
        expect(h.cellTexts('Monthly hours target')).toContain('9.000');
    });

    it('discards every change', async () => {
        const h = grid({ changes: three });
        await h.show('Before');
        await h.discard();

        expect(h.changes()).toEqual([]);
        expect(h.hasChangesBar()).toBe(false);
    });

    it('hands Review & save to the page', async () => {
        const h = grid({ changes: three });
        await h.reviewAndSave();

        expect(h.reviewCount()).toBe(1);
    });

    it('hands Copy link to the page, and says "Link copied" for 2 s once the page has copied', async () => {
        vi.useFakeTimers();
        const h = grid({ changes: three });
        await h.copyLink();

        expect(h.copyRequests()).toHaveLength(1);
        expect(h.copyRequests()[0]!.changes).toEqual(three);
        expect(h.copyLabel()).toBe('Copy link');

        h.copyRequests()[0]!.copied();
        await vi.advanceTimersByTimeAsync(0);
        expect(h.copyLabel()).toBe('Link copied');

        await vi.advanceTimersByTimeAsync(2000);
        expect(h.copyLabel()).toBe('Copy link');
    });
});

describe('read-only', () => {
    it('shows no edit affordance at all', async () => {
        const h = grid({ readonly: true, changes: [change('monthly_hours_target', '2026-10-01', '2026-10-31', 9000)] });

        expect(h.hasReadOnlyBadge()).toBe(true);
        expect(h.hasChangesBar()).toBe(false);
        expect(h.rowBadge('Monthly hours target')).toBeNull();

        await h.clickBucket('Monthly hours target', '2026-08');
        await h.pressOnCell('Contract type', 'Salaried', 'Enter');
        await h.dragAcross('Quarterly budget', '2026-Q1', '2026-Q3');
        expect(h.editor()).toBeNull();
    });
});

describe('gesture edge cases', () => {
    it('reads the buckets afresh while a handle is held, when the grid gains a year on the left', async () => {
        const h = grid({ rows: [quota] });
        await h.clickBucket('Quarterly budget', '2026-Q3');
        await h.findEditor();
        await h.pressHandle('end');

        // The page's data reloads mid-drag with a value years back: the grid now
        // starts earlier, and every bucket sits further right.
        await h.setRows([{ ...quota, periods: [p('2022-01-01', '2022-12-31', 1), ...quota.periods] }]);
        await h.moveHandle('Quarterly budget', '2027-Q1');
        await h.releaseHandle();
        await h.typeValue('1');
        await h.setValue();

        expect(h.changes()).toEqual([change('quarterly_budget', '2026-07-01', '2027-03-31', 1)]);
    });

    it('drops a drag when the pointer is cancelled, opening nothing', async () => {
        const h = grid();
        await h.startDrag('Quarterly budget', '2026-Q1', '2026-Q3');
        expect(h.isDragging()).toBe(true);

        await h.cancelPointer();
        expect(h.isDragging()).toBe(false);
        expect(h.editor()).toBeNull();
    });

    it('stops following a held handle when the pointer is cancelled', async () => {
        const h = grid();
        await h.clickBucket('Quarterly budget', '2026-Q3');
        await h.findEditor();
        await h.pressHandle('end');
        await h.cancelPointer();
        await h.moveHandle('Quarterly budget', '2027-Q2');
        await h.typeValue('1');
        await h.setValue();

        expect(h.changes()).toEqual([change('quarterly_budget', '2026-07-01', '2026-09-30', 1)]);
    });
});

describe('focus', () => {
    it('goes back to the cell the editor was opened from when it closes', async () => {
        const h = grid();
        await h.pressOnCell('Contract type', 'Salaried', 'Enter');
        await h.findEditor();
        await h.pressEscape();

        await vi.waitFor(() => expect(h.editor()).toBeNull());
        await vi.waitFor(() => expect(h.focusedName()).toMatch(/^Salaried/));
    });

    it('goes to the lane after a set value redrew the cell away', async () => {
        const h = grid();
        await h.pressOnCell('Quarterly budget', '100.000', 'Enter');
        await h.findEditor();
        await h.typeValue('80.000');
        await h.setValue();

        await vi.waitFor(() => expect(h.focusedName()).toMatch(/^80\.000/));
    });
});
