import { describe, expect, it } from 'vitest';
import type { TimelinePeriod } from '@/stock-components/lib/timeline';
import { renderPeriodGridChangeList } from './PeriodGridChangeList.harness';
import type { PeriodGridChange } from './periodGridEditing';
import type { PeriodGridRow } from './periodGridLayout';

/**
 * PeriodGridChangeList — the review step's list: grouped by row in row order,
 * each change's range at the row's recurrence and what it was and becomes, the
 * page's problems as alerts, and remove reporting the change's own index.
 */

type GridValue = number | string;

const p = (first_day: string | null, last_day: string | null, value: GridValue): TimelinePeriod<GridValue> => ({
    first_day,
    last_day,
    value,
});

const rows: PeriodGridRow<GridValue>[] = [
    { key: 'bonus', label: 'Monthly hours target', recurrence: 'monthly', periods: [p(null, '2026-06-30', 6000), p('2026-07-01', null, 8000)] },
    { key: 'quota', label: 'Quarterly budget', recurrence: 'quarterly', periods: [p(null, null, 80000)] },
    { key: 'car', label: 'Car allowance', recurrence: 'monthly', periods: [p(null, null, 3000)] },
];

// Given out of row order on purpose: the list groups by row, the indexes stay the page's.
const changes: PeriodGridChange<GridValue>[] = [
    { rowKey: 'quota', first_day: '2027-01-01', last_day: null, value: 90000 },
    { rowKey: 'bonus', first_day: '2026-06-01', last_day: '2026-08-31', value: 9000 },
    { rowKey: 'bonus', first_day: '2027-01-01', last_day: '2027-01-31', value: null },
];

const format = (value: GridValue) => (typeof value === 'number' ? value.toLocaleString('da-DK') : value);

describe('PeriodGridChangeList', () => {
    it('groups the changes by row, in row order, leaving out rows without changes', () => {
        const h = renderPeriodGridChangeList({ rows, changes, formatValue: format });

        expect(h.groups()).toEqual(['Monthly hours target', 'Quarterly budget']);
    });

    it('reads each change as its range, then before → after', () => {
        const h = renderPeriodGridChangeList({ rows, changes, formatValue: format });

        expect(h.items('Monthly hours target')).toEqual(['Jun 2026 – Aug 2026 6.000 / 8.000 → becomes 9.000', 'Jan 2027 8.000 → becomes No value']);
        expect(h.items('Quarterly budget')).toEqual(['From Q1 2027, no end date 80.000 → becomes 90.000']);
    });

    it('emits the index of the removed change in the given list', async () => {
        const h = renderPeriodGridChangeList({ rows, changes, formatValue: format });
        await h.remove('Monthly hours target', 1);
        await h.remove('Quarterly budget', 0);

        expect(h.removed()).toEqual([2, 0]);
    });

    it("shows the page's problems under the change they concern, as alerts", () => {
        const h = renderPeriodGridChangeList({
            rows,
            changes,
            formatValue: format,
            problems: (_, index) => (index === 1 ? ['Periods must not overlap.', "'x' is not a number."] : []),
        });

        expect(h.problems('Monthly hours target', 0)).toEqual(['Periods must not overlap.', "'x' is not a number."]);
        expect(h.problems('Monthly hours target', 1)).toEqual([]);
        expect(h.problems('Quarterly budget', 0)).toEqual([]);
    });
});
