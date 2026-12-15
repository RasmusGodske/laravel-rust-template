import { describe, expect, it } from 'vitest';
import type { TimelinePeriod } from '@/stock-components/lib/timeline';
import { createTimelineCalendarScale } from '@/stock-components/lib/timelineCalendarScale';
import { layoutPeriodGridRow, type PeriodGridRow } from './periodGridLayout';
import {
    describePeriodGridCell,
    fitPeriodGridText,
    formatPeriodGridValue,
    periodGridDurationText,
    periodGridRangeText,
    labelPeriodGridCell,
    severalValuesText,
    type PeriodGridValueFormatter,
} from './periodGridText';

const p = (first_day: string | null, last_day: string | null, value: number): TimelinePeriod<number> => ({
    first_day,
    last_day,
    value,
});

const scale = createTimelineCalendarScale(2026, 2026, 720);
const cells = (recurrence: PeriodGridRow<number>['recurrence'], periods: TimelinePeriod<number>[]) =>
    layoutPeriodGridRow({ key: 'row', recurrence, periods }, 2026, 2026, scale);
const plain = (value: number) => String(value);

describe('formatPeriodGridValue', () => {
    it('formats numbers in the locale and anything else as text', () => {
        expect(formatPeriodGridValue(6000, false, 'da-DK')).toBe('6.000');
        expect(formatPeriodGridValue(0.065, false, 'en-US')).toBe('0.065');
        expect(formatPeriodGridValue('Salaried', false, 'en-US')).toBe('Salaried');
    });

    it('shortens thousands when compact', () => {
        expect(formatPeriodGridValue(8000, true, 'en-US')).toBe('8k');
        expect(formatPeriodGridValue(6500, true, 'da-DK')).toBe('6,5k');
        expect(formatPeriodGridValue(950, true, 'en-US')).toBe('950');
    });
});

describe('fitPeriodGridText', () => {
    it('shows the full value when it fits, else the compact form, else nothing', () => {
        expect(fitPeriodGridText('160,000', '160k', false, 200)).toBe('160,000');
        expect(fitPeriodGridText('160,000', '160k', false, 50)).toBe('160k');
        expect(fitPeriodGridText('160,000', '160k', false, 20)).toBe('');
    });

    it('cuts a text value short with an ellipsis', () => {
        expect(fitPeriodGridText('Salaried', 'Salaried', true, 50)).toBe('Salar…');
    });
});

describe('severalValuesText', () => {
    const parts = [
        { first_day: '2026-04-01', last_day: '2026-04-14', value: 6000 },
        { first_day: '2026-04-15', last_day: '2026-04-30', value: 6500 },
    ];

    it('shows the values side by side when they fit, else how many there are', () => {
        expect(severalValuesText(parts, plain, 176)).toBe('6000 / 6500');
        expect(severalValuesText(parts, plain, 56)).toBe('2 values');
    });

    it('shows a stretch without a value as a dash', () => {
        expect(severalValuesText([{ ...parts[0]!, value: null }, parts[1]!], plain, 176)).toBe('– / 6500');
    });
});

describe('range and duration copy', () => {
    it('names open ends', () => {
        expect(periodGridRangeText(null, '2026-03-31')).toBe('No start date → 31 Mar 2026');
        expect(periodGridRangeText('2026-01-01', null)).toBe('1 Jan 2026 → No end date');
    });

    it('counts whole months and years, else days', () => {
        expect(periodGridDurationText('2026-01-01', '2026-03-31')).toBe('3 months');
        expect(periodGridDurationText('2026-02-01', '2026-02-28')).toBe('1 month');
        expect(periodGridDurationText('2025-01-01', '2026-12-31')).toBe('2 years');
        expect(periodGridDurationText('2026-04-15', '2026-06-30')).toBe('77 days');
        expect(periodGridDurationText(null, '2026-06-30')).toBe('');
    });
});

describe('hover cards', () => {
    it('shows a value with its days and length', () => {
        const [cell] = cells('quarterly', [p('2026-01-01', '2026-03-31', 80000)]);
        expect(describePeriodGridCell(cell!, plain)).toEqual({
            title: '80000',
            lines: ['1 Jan 2026 → 31 Mar 2026 · 3 months'],
        });
    });

    it('says when a value has no start or end', () => {
        const [cell] = cells('monthly', [p(null, null, 5)]);
        expect(describePeriodGridCell(cell!, plain).lines).toEqual(['No start date → No end date']);
    });

    it('shows each part of a bucket holding several values', () => {
        const several = cells('monthly', [p(null, '2026-04-14', 6000), p('2026-04-15', null, 6500)])[1]!;
        expect(describePeriodGridCell(several, plain)).toEqual({
            title: 'Apr 2026',
            lines: ['1–14 Apr: 6000', '15–30 Apr: 6500'],
        });
    });

    it('labels quarter and year buckets', () => {
        const periods = [p(null, '2026-04-14', 1), p('2026-04-15', null, 2)];
        expect(describePeriodGridCell(cells('quarterly', periods)[1]!, plain).title).toBe('Q2 2026');
        expect(describePeriodGridCell(cells('yearly', periods)[0]!, plain).title).toBe('2026');
    });

    it('shows "No value" with the gap it spans', () => {
        const empty = cells('monthly', [p(null, '2026-03-31', 2500), p('2026-06-01', null, 3000)])[1]!;
        expect(describePeriodGridCell(empty, plain)).toEqual({
            title: 'No value',
            lines: ['1 Apr 2026 → 31 May 2026 · 2 months'],
        });
    });
});

describe('labelPeriodGridCell', () => {
    const format: PeriodGridValueFormatter<number> = (value, { compact }) => (compact ? `${value / 1000}k` : `${value} kr`);

    it('formats the label with the given formatter', () => {
        const [cell] = cells('yearly', [p(null, null, 8000)]);
        expect(labelPeriodGridCell(cell!, 0, 0, format).text).toBe('8000 kr');
    });

    it('asks the formatter for its compact form when the bar is narrow', () => {
        const [cell] = cells('monthly', [p('2026-03-01', '2026-03-31', 8000)]);
        expect(labelPeriodGridCell(cell!, 0, 0, format).text).toBe('8k');
    });

    it('keeps one label in the visible part of a wide bar as the view moves', () => {
        const [cell] = cells('yearly', [p('2026-01-01', '2026-12-31', 8000)]);
        const left = cell!.left;
        expect(labelPeriodGridCell(cell!, 100, 400, format).labelX).toBe(250 - left);
        expect(labelPeriodGridCell(cell!, 300, 600, format).labelX).toBe(450 - left);
    });
});
