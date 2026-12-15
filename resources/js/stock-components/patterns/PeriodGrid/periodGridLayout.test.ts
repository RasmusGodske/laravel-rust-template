import { describe, expect, it } from 'vitest';
import type { TimelinePeriod } from '@/stock-components/lib/timeline';
import { createTimelineCalendarScale } from '@/stock-components/lib/timelineCalendarScale';
import {
    layoutPeriodGridRow,
    periodGridCellView,
    periodGridLabelCenter,
    periodGridLines,
    periodGridYears,
    visibleCellPart,
    type PeriodGridRow,
} from './periodGridLayout';

const p = (first_day: string | null, last_day: string | null, value: number): TimelinePeriod<number> => ({
    first_day,
    last_day,
    value,
});

const row = (recurrence: PeriodGridRow<number>['recurrence'], periods: TimelinePeriod<number>[]): PeriodGridRow<number> => ({
    key: 'row',
    recurrence,
    periods,
});

// 2026 only, 720px: a month is 60px, a quarter 180px.
const scale = createTimelineCalendarScale(2026, 2026, 720);
const layout = (r: PeriodGridRow<number>) => layoutPeriodGridRow(r, 2026, 2026, scale);

describe('periodGridYears', () => {
    it('runs from a year before the earliest day to a year past the latest', () => {
        const rows = [row('monthly', [p('2023-05-01', '2028-02-29', 1)])];
        expect(periodGridYears(rows, '2026-10-06')).toEqual({ firstYear: 2022, lastYear: 2029 });
    });

    it('always includes the year before today and next year', () => {
        expect(periodGridYears([row('monthly', [p(null, null, 1)])], '2026-10-06')).toEqual({
            firstYear: 2025,
            lastYear: 2027,
        });
        expect(periodGridYears([], '2026-10-06')).toEqual({ firstYear: 2025, lastYear: 2027 });
    });

    it('adds the years the viewer scrolled towards', () => {
        expect(periodGridYears([], '2026-10-06', 2, 3)).toEqual({ firstYear: 2023, lastYear: 2030 });
    });
});

describe('layoutPeriodGridRow', () => {
    it('draws consecutive buckets of the same value as one bar', () => {
        const cells = layout(row('monthly', [p('2026-02-01', '2026-04-30', 5)]));
        expect(cells).toHaveLength(1);
        expect(cells[0]).toMatchObject({ kind: 'value', left: 62, width: 176, openStart: false, openEnd: false });
    });

    it('starts a new bar where the value changes on a bucket boundary', () => {
        const cells = layout(row('quarterly', [p(null, '2026-06-30', 80000), p('2026-07-01', null, 100000)]));
        expect(cells.map(c => c.kind)).toEqual(['value', 'value']);
        expect(cells.map(c => (c.kind === 'value' ? c.period.value : null))).toEqual([80000, 100000]);
    });

    it('joins open ends to the edge of the grid', () => {
        const [cell] = layout(row('monthly', [p(null, null, 1)]));
        expect(cell).toMatchObject({ kind: 'value', left: 0, width: 720, openStart: true, openEnd: true });
    });

    it('draws a bucket holding two values as one several-values cell', () => {
        const cells = layout(row('monthly', [p(null, '2026-04-14', 6000), p('2026-04-15', null, 6500)]));
        expect(cells.map(c => c.kind)).toEqual(['value', 'several', 'value']);

        const several = cells[1]!;
        expect(several.kind === 'several' && several.parts).toEqual([
            { first_day: '2026-04-01', last_day: '2026-04-14', value: 6000 },
            { first_day: '2026-04-15', last_day: '2026-04-30', value: 6500 },
        ]);
        expect(several).toMatchObject({ left: 182, width: 56 });
    });

    it('draws empty buckets between values as one "No value" cell spanning the gap', () => {
        const cells = layout(row('monthly', [p(null, '2026-03-31', 2500), p('2026-06-01', null, 3000)]));
        expect(cells.map(c => c.kind)).toEqual(['value', 'empty', 'value']);
        expect(cells[1]).toMatchObject({ first_day: '2026-04-01', last_day: '2026-05-31', left: 182, width: 116 });
    });

    it('reports the whole gap even when it starts inside a bucket', () => {
        const cells = layout(row('monthly', [p(null, '2026-03-14', 1), p('2026-06-01', null, 2)]));
        expect(cells.map(c => c.kind)).toEqual(['value', 'several', 'empty', 'value']);
        expect(cells[2]).toMatchObject({ first_day: '2026-03-15', last_day: '2026-05-31' });
    });

    it('draws nothing before the first value or after the last', () => {
        const cells = layout(row('monthly', [p('2026-05-01', '2026-06-30', 1)]));
        expect(cells).toHaveLength(1);
        expect(cells[0]).toMatchObject({ kind: 'value', left: 242, width: 116 });
    });

    it('draws nothing for a row without values', () => {
        expect(layout(row('monthly', []))).toEqual([]);
    });

    it('reads each row at its own recurrence', () => {
        const periods = [p(null, '2026-04-14', 1), p('2026-04-15', null, 2)];
        expect(layout(row('monthly', periods))).toHaveLength(3);
        expect(layout(row('quarterly', periods)).map(c => c.kind)).toEqual(['value', 'several', 'value']);
        expect(layout(row('yearly', periods)).map(c => c.kind)).toEqual(['several']);
    });
});

describe('periodGridLines', () => {
    it('draws a line at every month boundary but the left edge, strongest at years', () => {
        const lines = periodGridLines(2025, 2026, 720);
        expect(lines).toHaveLength(23);
        expect(lines[0]).toEqual({ key: '2025-2', x: 60, kind: 'month' });
        expect(lines[2]).toEqual({ key: '2025-4', x: 180, kind: 'quarter' });
        expect(lines.find(l => l.x === 720)?.kind).toBe('year');
    });
});

describe('label placement', () => {
    it('centres the label in the part of the cell in view', () => {
        // A 2000px bar from 0; the view shows 500..1100 → middle at 800.
        expect(periodGridLabelCenter(0, 2000, 500, 1100, 60)).toBe(800);
        // Scrolled further: the label follows.
        expect(periodGridLabelCenter(0, 2000, 900, 1500, 60)).toBe(1200);
    });

    it('keeps the label whole at the edge of the cell', () => {
        // Only the cell's last 20px are in view; the label stops 30px short of the end.
        expect(periodGridLabelCenter(0, 2000, 1980, 2580, 60)).toBe(1970);
    });

    it('sits in the middle when the view is not measured or misses the cell', () => {
        expect(periodGridLabelCenter(100, 300, 0, 0, 60)).toBe(150);
        expect(periodGridLabelCenter(100, 300, 1000, 1600, 60)).toBe(150);
    });

    it('measures the visible part of a cell', () => {
        expect(visibleCellPart(100, 300, 250, 900)).toEqual({ width: 150, center: 225 });
    });
});

describe('periodGridCellView', () => {
    it('gives a cell in view the live view', () => {
        expect(periodGridCellView({ left: 100, width: 300 }, 350, 900)).toEqual({ start: 350, end: 900 });
    });

    it('gives every cell out of view the same unchanging value, wherever the view is', () => {
        const before = periodGridCellView({ left: 2000, width: 60 }, 0, 600);
        const after = periodGridCellView({ left: 0, width: 60 }, 700, 1300);
        expect(after).toBe(before);
    });

    it('puts every cell out of view while the view is unmeasured', () => {
        const cell = { left: 0, width: 720 };
        expect(periodGridCellView(cell, 300, 300)).toBe(periodGridCellView({ left: 5000, width: 60 }, 0, 600));
    });
});
