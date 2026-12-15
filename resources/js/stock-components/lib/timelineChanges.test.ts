import { describe, it, expect } from 'vitest';
import type { TimelineChange, TimelinePeriod } from './timeline';
import { applyTimelineChange, applyTimelineChanges, diffTimelinePeriods } from './timelineChanges';
import sharedCases from './timelineChanges.cases.json';

type Value = string | number;

type PeriodChangeCase = {
    name: string;
    before: TimelinePeriod<Value>[];
    changes: TimelineChange<Value>[];
    after: TimelinePeriod<Value>[];
};

// Shared cases: one file of before/changes/after triples, so any other implementation can run the same ones.
const cases: PeriodChangeCase[] = sharedCases.cases;

function period(first_day: string | null, last_day: string | null, value: Value): TimelinePeriod<Value> {
    return { first_day, last_day, value };
}

describe('applyTimelineChanges (shared cases)', () => {
    it.each(cases)('$name', ({ before, changes, after }) => {
        expect(applyTimelineChanges(before, changes)).toEqual(after);
    });
});

describe('diffTimelinePeriods (shared cases)', () => {
    it.each(cases)('applying the diff to before gives after: $name', ({ before, after }) => {
        expect(applyTimelineChanges(before, diffTimelinePeriods(before, after))).toEqual(after);
    });
});

describe('applyTimelineChange', () => {
    it('applies a single change the same way as a one-item list', () => {
        const before = [period(null, null, 1)];
        const change: TimelineChange<Value> = { first_day: '2026-07-01', last_day: '2026-07-31', value: 8 };

        expect(applyTimelineChange(before, change)).toEqual(applyTimelineChanges(before, [change]));
    });

    it('leaves the input periods untouched', () => {
        const before = [period('2026-01-01', null, 1)];

        applyTimelineChange(before, { first_day: '2026-03-01', last_day: null, value: 2 });

        expect(before).toEqual([period('2026-01-01', null, 1)]);
    });

    it('treats a number and its string form as different values', () => {
        const before = [period('2026-01-01', '2026-01-31', 12)];

        expect(applyTimelineChange(before, { first_day: '2026-02-01', last_day: '2026-02-28', value: '12' })).toEqual([
            period('2026-01-01', '2026-01-31', 12),
            period('2026-02-01', '2026-02-28', '12'),
        ]);
    });

    it('returns plain periods without presentation fields', () => {
        const before: TimelinePeriod<Value>[] = [{ first_day: '2026-01-01', last_day: null, value: 1, tone: 'current' }];

        expect(applyTimelineChange(before, { first_day: '2026-03-01', last_day: null, value: 2 })).toEqual([
            period('2026-01-01', '2026-02-28', 1),
            period('2026-03-01', null, 2),
        ]);
    });
});

describe('diffTimelinePeriods', () => {
    it('finds no changes between equal histories', () => {
        const history = [period(null, '2025-12-31', 1), period('2026-01-01', null, 2)];

        expect(diffTimelinePeriods(history, history)).toEqual([]);
    });

    it('describes a replaced span as one change', () => {
        expect(
            diffTimelinePeriods(
                [period(null, null, 1)],
                [period(null, '2026-06-30', 1), period('2026-07-01', '2026-07-31', 8), period('2026-08-01', null, 1)],
            ),
        ).toEqual([{ first_day: '2026-07-01', last_day: '2026-07-31', value: 8 }]);
    });

    it('describes a removed span as a clearing change', () => {
        expect(
            diffTimelinePeriods(
                [period('2026-01-01', null, 'Sales')],
                [period('2026-01-01', '2026-03-31', 'Sales'), period('2026-05-01', null, 'Sales')],
            ),
        ).toEqual([{ first_day: '2026-04-01', last_day: '2026-04-30', value: null }]);
    });

    it('joins consecutive differing days that become the same value', () => {
        expect(
            diffTimelinePeriods(
                [period('2026-01-01', '2026-03-31', 1), period('2026-04-01', '2026-06-30', 2)],
                [period('2026-01-01', '2026-06-30', 9)],
            ),
        ).toEqual([{ first_day: '2026-01-01', last_day: '2026-06-30', value: 9 }]);
    });

    it('keeps changes separate when an unchanged span lies between them', () => {
        expect(
            diffTimelinePeriods(
                [period('2026-01-01', '2026-01-31', 1), period('2026-02-01', '2026-02-28', 9), period('2026-03-01', '2026-03-31', 1)],
                [period('2026-01-01', '2026-03-31', 9)],
            ),
        ).toEqual([
            { first_day: '2026-01-01', last_day: '2026-01-31', value: 9 },
            { first_day: '2026-03-01', last_day: '2026-03-31', value: 9 },
        ]);
    });

    it('splits a run where the new value changes', () => {
        expect(diffTimelinePeriods([], [period('2026-01-01', '2026-01-31', 1), period('2026-02-01', null, 2)])).toEqual([
            { first_day: '2026-01-01', last_day: '2026-01-31', value: 1 },
            { first_day: '2026-02-01', last_day: null, value: 2 },
        ]);
    });

    it('carries open ends through to the changes', () => {
        expect(diffTimelinePeriods([period(null, null, 1)], [])).toEqual([{ first_day: null, last_day: null, value: null }]);
    });
});
