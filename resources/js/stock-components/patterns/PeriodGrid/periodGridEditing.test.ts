import { describe, expect, it } from 'vitest';
import type { TimelinePeriod } from '@/stock-components/lib/timeline';
import { timelineBuckets } from '@/stock-components/lib/timelineBuckets';
import { createTimelineCalendarScale } from '@/stock-components/lib/timelineCalendarScale';
import {
    editPeriodGrid,
    extendPeriodGridRange,
    normalizePeriodGridChanges,
    periodGridAutoscroll,
    periodGridBucketAt,
    periodGridBuckets,
    periodGridChangedMonths,
    periodGridChangeNote,
    periodGridChangeOrder,
    periodGridEditedPeriods,
    periodGridFromOptions,
    periodGridPartEdits,
    periodGridPartValues,
    periodGridRangeBetween,
    periodGridRangeLabel,
    periodGridRangeSpan,
    periodGridReplacedCount,
    periodGridStoredWithin,
    periodGridUntilOptions,
    periodGridValuesOver,
    periodGridWholePeriodRange,
    resizePeriodGridRange,
    samePeriodGridChanges,
    setPeriodGridRangeEnd,
    setPeriodGridRangeStart,
    type PeriodGridChange,
} from './periodGridEditing';
import type { PeriodGridRow } from './periodGridLayout';

const p = (first_day: string | null, last_day: string | null, value: number): TimelinePeriod<number> => ({
    first_day,
    last_day,
    value,
});

const bonus: PeriodGridRow<number> = {
    key: 'bonus',
    label: 'Monthly hours target',
    recurrence: 'monthly',
    periods: [p(null, '2026-04-14', 6000), p('2026-04-15', '2026-06-30', 6500), p('2026-07-01', null, 8000)],
};

const quota: PeriodGridRow<number> = {
    key: 'quota',
    label: 'Quarterly budget',
    recurrence: 'quarterly',
    periods: [p(null, '2026-06-30', 80000), p('2026-07-01', null, 100000)],
};

const rows = [bonus, quota];
const format = (value: number) => value.toLocaleString('da-DK');

// 2026 only, 720px: a month is 60px, a quarter 180px.
const scale = createTimelineCalendarScale(2026, 2026, 720);
const months = periodGridBuckets('monthly', 2026, 2026, scale);
const quarters = periodGridBuckets('quarterly', 2026, 2026, scale);

describe('changes', () => {
    it('writes an edit as a change and keeps the rows as they were', () => {
        const changes = editPeriodGrid(rows, [], 'bonus', [{ first_day: '2026-09-01', last_day: '2026-09-30', value: 9000 }]);

        expect(changes).toEqual([{ rowKey: 'bonus', first_day: '2026-09-01', last_day: '2026-09-30', value: 9000 }]);
        expect(bonus.periods).toHaveLength(3);
    });

    it('drops a change when the value is edited back to what is saved', () => {
        const once = editPeriodGrid(rows, [], 'bonus', [{ first_day: '2026-09-01', last_day: '2026-09-30', value: 9000 }]);
        const back = editPeriodGrid(rows, once, 'bonus', [{ first_day: '2026-09-01', last_day: '2026-09-30', value: 8000 }]);

        expect(back).toEqual([]);
    });

    it('keeps only the part of a change that still differs', () => {
        const wide = editPeriodGrid(rows, [], 'bonus', [{ first_day: '2026-08-01', last_day: '2026-10-31', value: 9000 }]);
        const narrowed = editPeriodGrid(rows, wide, 'bonus', [{ first_day: '2026-08-01', last_day: '2026-08-31', value: 8000 }]);

        expect(narrowed).toEqual([{ rowKey: 'bonus', first_day: '2026-09-01', last_day: '2026-10-31', value: 9000 }]);
    });

    it('orders the minimal list by row, then by day, and drops unknown rows', () => {
        const given: PeriodGridChange<number>[] = [
            { rowKey: 'quota', first_day: '2026-10-01', last_day: null, value: 90000 },
            { rowKey: 'nope', first_day: null, last_day: null, value: 1 },
            { rowKey: 'bonus', first_day: '2026-12-01', last_day: '2026-12-31', value: 1 },
            { rowKey: 'bonus', first_day: '2026-01-01', last_day: '2026-01-31', value: 1 },
        ];

        expect(normalizePeriodGridChanges(rows, given).map(change => [change.rowKey, change.first_day])).toEqual([
            ['bonus', '2026-01-01'],
            ['bonus', '2026-12-01'],
            ['quota', '2026-10-01'],
        ]);
    });

    it('clears a span with a null value', () => {
        const changes = editPeriodGrid(rows, [], 'bonus', [{ first_day: '2026-05-01', last_day: '2026-05-31', value: null }]);

        expect(periodGridEditedPeriods(bonus.periods, changes)).toEqual([
            p(null, '2026-04-14', 6000),
            p('2026-04-15', '2026-04-30', 6500),
            p('2026-06-01', '2026-06-30', 6500),
            p('2026-07-01', null, 8000),
        ]);
    });

    it('reuses the saved period objects the changes leave alone', () => {
        const changes = editPeriodGrid(rows, [], 'bonus', [{ first_day: '2026-07-01', last_day: '2026-07-31', value: 1 }]);
        const edited = periodGridEditedPeriods(bonus.periods, changes);

        expect(edited[0]).toBe(bonus.periods[0]);
        expect(edited[1]).toBe(bonus.periods[1]);
    });

    it('compares change lists change by change', () => {
        const a = [{ rowKey: 'bonus', first_day: null, last_day: null, value: 1 }];

        expect(samePeriodGridChanges(a, [{ ...a[0]! }])).toBe(true);
        expect(samePeriodGridChanges(a, [{ ...a[0]!, value: 2 }])).toBe(false);
        expect(samePeriodGridChanges(a, [])).toBe(false);
    });

    it('steps through changes by first day, then by row', () => {
        const changes: PeriodGridChange<number>[] = [
            { rowKey: 'bonus', first_day: '2026-09-01', last_day: '2026-09-30', value: 1 },
            { rowKey: 'quota', first_day: '2026-01-01', last_day: '2026-03-31', value: 1 },
            { rowKey: 'quota', first_day: '2026-09-01', last_day: '2026-09-30', value: 1 },
            { rowKey: 'bonus', first_day: null, last_day: '2025-12-31', value: 1 },
        ];

        expect(periodGridChangeOrder(rows, changes)).toEqual([3, 1, 0, 2]);
    });
});

describe('ranges', () => {
    it('finds the bucket under a lane pixel, clamped to the grid', () => {
        expect(periodGridBucketAt(months, 0)).toBe(0);
        expect(periodGridBucketAt(months, 61)).toBe(1);
        expect(periodGridBucketAt(months, -20)).toBe(0);
        expect(periodGridBucketAt(months, 9999)).toBe(11);
    });

    it('makes a range from a drag in either direction', () => {
        expect(periodGridRangeBetween(months, 5, 2)).toEqual({ first_day: '2026-03-01', last_day: '2026-06-30' });
    });

    it('extends a range with shift-click: before it moves the start, else the end', () => {
        const range = { first_day: '2026-04-01', last_day: '2026-04-30' };

        expect(extendPeriodGridRange(range, months[1]!)).toEqual({ first_day: '2026-02-01', last_day: '2026-04-30' });
        expect(extendPeriodGridRange(range, months[7]!)).toEqual({ first_day: '2026-04-01', last_day: '2026-08-31' });
        expect(extendPeriodGridRange({ first_day: null, last_day: '2026-01-31' }, months[2]!)).toEqual({
            first_day: null,
            last_day: '2026-03-31',
        });
    });

    it('resizes a range by an edge, never past the other end', () => {
        const range = { first_day: '2026-04-01', last_day: '2026-06-30' };

        expect(resizePeriodGridRange(range, 'start', months, 1)).toEqual({ first_day: '2026-02-01', last_day: '2026-06-30' });
        expect(resizePeriodGridRange(range, 'start', months, 9)).toEqual({ first_day: '2026-06-01', last_day: '2026-06-30' });
        expect(resizePeriodGridRange(range, 'end', months, 10)).toEqual({ first_day: '2026-04-01', last_day: '2026-11-30' });
        expect(resizePeriodGridRange(range, 'end', months, 0)).toEqual({ first_day: '2026-04-01', last_day: '2026-04-30' });
        expect(resizePeriodGridRange({ first_day: null, last_day: null }, 'end', months, 3)).toEqual({
            first_day: null,
            last_day: '2026-04-30',
        });
    });

    it('selects the whole buckets of a period on double-click, keeping open ends open', () => {
        expect(periodGridWholePeriodRange(p('2026-04-15', '2026-06-30', 1), 'monthly')).toEqual({
            first_day: '2026-05-01',
            last_day: '2026-06-30',
        });
        expect(periodGridWholePeriodRange(p(null, '2026-04-14', 1), 'monthly')).toEqual({ first_day: null, last_day: '2026-03-31' });
        expect(periodGridWholePeriodRange(p('2026-07-01', null, 1), 'quarterly')).toEqual({ first_day: '2026-07-01', last_day: null });
        expect(periodGridWholePeriodRange(p('2026-04-02', '2026-04-20', 1), 'monthly')).toBeNull();
    });

    it('offers every bucket in From and the buckets from the start on in Until', () => {
        expect(periodGridFromOptions(quarters).map(option => option.label)).toEqual(['No start date', 'Q1 2026', 'Q2 2026', 'Q3 2026', 'Q4 2026']);
        expect(periodGridUntilOptions(quarters, '2026-07-01').map(option => option.label)).toEqual(['Q3 2026', 'Q4 2026', 'No end date']);
    });

    it('moves Until along when From passes it', () => {
        const range = { first_day: '2026-01-01', last_day: '2026-03-31' };

        expect(setPeriodGridRangeStart(range, months, '2026-05-01')).toEqual({ first_day: '2026-05-01', last_day: '2026-05-31' });
        expect(setPeriodGridRangeStart(range, months, '2026-02-01')).toEqual({ first_day: '2026-02-01', last_day: '2026-03-31' });
        expect(setPeriodGridRangeStart(range, months, 'start')).toEqual({ first_day: null, last_day: '2026-03-31' });
        expect(setPeriodGridRangeEnd(range, 'end')).toEqual({ first_day: '2026-01-01', last_day: null });
    });

    it('counts the later values a range swallows', () => {
        expect(periodGridReplacedCount(bonus.periods, { first_day: '2026-04-01', last_day: '2026-07-31' })).toBe(2);
        expect(periodGridReplacedCount(bonus.periods, { first_day: '2026-08-01', last_day: '2026-08-31' })).toBe(0);
        expect(periodGridReplacedCount(bonus.periods, { first_day: '2026-03-01', last_day: null })).toBe(2);
    });

    it('knows whether anything is stored in a range', () => {
        const car = [p(null, '2026-03-31', 2500), p('2026-06-01', null, 3000)];

        expect(periodGridStoredWithin(car, { first_day: '2026-04-01', last_day: '2026-05-31' })).toBe(false);
        expect(periodGridStoredWithin(car, { first_day: '2026-04-01', last_day: '2026-06-30' })).toBe(true);
    });

    it('places a range in the lane, open ends at the grid edges', () => {
        expect(periodGridRangeSpan({ first_day: '2026-03-01', last_day: '2026-04-30' }, scale)).toEqual({ x0: 120, x1: 240 });
        expect(periodGridRangeSpan({ first_day: null, last_day: null }, scale)).toEqual({ x0: 0, x1: 720 });
        expect(periodGridRangeSpan({ first_day: '2020-01-01', last_day: '2030-01-01' }, scale)).toEqual({ x0: 0, x1: 720 });
    });
});

describe('words', () => {
    it('lists the values over a range without repeats, gaps as No value', () => {
        const car = [p(null, '2026-03-31', 2500), p('2026-06-01', null, 3000)];

        expect(periodGridValuesOver(bonus.periods, { first_day: '2026-04-01', last_day: '2026-04-30' }, format)).toBe('6.000 / 6.500');
        expect(periodGridValuesOver(car, { first_day: '2026-03-01', last_day: '2026-06-30' }, format)).toBe('2.500 / No value / 3.000');
        expect(periodGridValuesOver(car, { first_day: '2026-04-01', last_day: '2026-05-31' }, format)).toBe('No value');
        expect(periodGridValuesOver([p('2026-02-01', null, 1)], { first_day: null, last_day: null }, format)).toBe('No value / 1');
        expect(periodGridValuesOver([p(null, null, 1)], { first_day: null, last_day: null }, format)).toBe('1');
    });

    it('names a range at the row recurrence', () => {
        expect(periodGridRangeLabel('monthly', { first_day: '2026-07-01', last_day: '2026-09-30' })).toBe('Jul 2026 – Sep 2026');
        expect(periodGridRangeLabel('quarterly', { first_day: '2026-07-01', last_day: '2026-09-30' })).toBe('Q3 2026');
        expect(periodGridRangeLabel('yearly', { first_day: '2026-01-01', last_day: '2026-12-31' })).toBe('2026');
        expect(periodGridRangeLabel('monthly', { first_day: '2026-10-01', last_day: null })).toBe('From Oct 2026, no end date');
        expect(periodGridRangeLabel('monthly', { first_day: null, last_day: '2026-06-30' })).toBe('Until Jun 2026');
        expect(periodGridRangeLabel('monthly', { first_day: null, last_day: null })).toBe('All dates');
        expect(periodGridRangeLabel('monthly', { first_day: '2026-04-15', last_day: '2026-06-30' })).toBe('15 Apr 2026 – Jun 2026');
        expect(periodGridRangeLabel('quarterly', { first_day: '2026-02-01', last_day: '2026-03-31' })).toBe('Feb 2026 – Q1 2026');
    });

    it('notes what a changed span was, or will be', () => {
        const changes = [{ first_day: '2026-09-01', last_day: '2026-09-30' }];
        const edited = periodGridEditedPeriods(bonus.periods, [{ ...changes[0]!, value: 9000 }]);
        const span = { first_day: '2026-09-01', last_day: '2026-09-30' };

        expect(periodGridChangeNote(bonus.periods, edited, changes, span, 'after', format)).toBe('Was 8.000');
        expect(periodGridChangeNote(bonus.periods, edited, changes, span, 'before', format)).toBe('Will be 9.000');
        expect(periodGridChangeNote(bonus.periods, edited, changes, { first_day: '2026-01-01', last_day: '2026-01-31' }, 'after', format)).toBeNull();
    });

    it('marks the months a change touches on the axis', () => {
        expect(periodGridChangedMonths([{ first_day: '2026-03-15', last_day: '2026-04-30' }], 2026, 2026, 720).map(m => m.key)).toEqual([
            '2026-03',
            '2026-04',
        ]);
        expect(periodGridChangedMonths([{ first_day: '2026-11-01', last_day: null }], 2026, 2026, 720)).toEqual([
            { key: '2026-11', x: 630 },
            { key: '2026-12', x: 690 },
        ]);
    });
});

describe('several values in a bucket', () => {
    const parts = [
        { first_day: '2026-04-01', last_day: '2026-04-14', value: 6000 },
        { first_day: '2026-04-15', last_day: '2026-04-30', value: 6500 },
    ];
    const parse = (text: string) => {
        const value = Number(text.replace(/\./g, ''));

        return Number.isNaN(value) ? { ok: false as const, message: `'${text}' is not a number` } : { ok: true as const, value };
    };

    it('edits only the parts whose text became another value', () => {
        const { edits, problems } = periodGridPartEdits(
            [
                { part: parts[0]!, text: '6.000' },
                { part: parts[1]!, text: '7.000' },
            ],
            parse,
        );

        expect(edits).toEqual([{ first_day: '2026-04-15', last_day: '2026-04-30', value: 7000 }]);
        expect(problems).toEqual([null, null]);
    });

    it('reports a part whose text is not a value, and leaves emptied parts alone', () => {
        const { edits, problems } = periodGridPartEdits(
            [
                { part: parts[0]!, text: '' },
                { part: parts[1]!, text: 'abc' },
            ],
            parse,
        );

        expect(edits).toEqual([]);
        expect(problems).toEqual([null, "'abc' is not a number"]);
    });

    it('offers each distinct value for the whole bucket', () => {
        expect(periodGridPartValues([...parts, { first_day: '2026-05-01', last_day: '2026-05-31', value: null }])).toEqual([6000, 6500]);
    });
});

describe('autoscroll', () => {
    it('scrolls near the edges of the view while a handle is dragged', () => {
        expect(periodGridAutoscroll(10, 0, 600)).toBe(-12);
        expect(periodGridAutoscroll(300, 0, 600)).toBe(0);
        expect(periodGridAutoscroll(590, 0, 600)).toBe(12);
    });
});

it('buckets carry their place in the lane', () => {
    expect(timelineBuckets('quarterly', 2026, 2026)).toHaveLength(4);
    expect(quarters.map(bucket => [bucket.x0, bucket.x1])).toEqual([
        [0, 180],
        [180, 360],
        [360, 540],
        [540, 720],
    ]);
});
