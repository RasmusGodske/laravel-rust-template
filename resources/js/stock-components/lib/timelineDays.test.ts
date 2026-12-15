import { describe, it, expect } from 'vitest';
import { dayToUtcDate, utcDateToDay, inclusiveDaysToDrawingRange, drawingRangeToInclusiveDays, shiftDay } from './timelineDays';

describe('dayToUtcDate / utcDateToDay', () => {
    it('parses a calendar-day string as UTC midnight', () => {
        expect(dayToUtcDate('2026-09-01').toISOString()).toBe('2026-09-01T00:00:00.000Z');
    });

    it('round-trips a day string through Date and back', () => {
        expect(utcDateToDay(dayToUtcDate('2026-09-01'))).toBe('2026-09-01');
    });
});

describe('inclusiveDaysToDrawingRange', () => {
    it('a September span (first_day 2026-09-01, last_day 2026-09-30) draws a bar ending at the start of 1 Oct', () => {
        const { from, to } = inclusiveDaysToDrawingRange('2026-09-01', '2026-09-30');
        expect(from?.toISOString()).toBe('2026-09-01T00:00:00.000Z');
        expect(to?.toISOString()).toBe('2026-10-01T00:00:00.000Z');
    });

    it('a single-day period (first_day === last_day) draws a one-day-wide bar', () => {
        const { from, to } = inclusiveDaysToDrawingRange('2026-09-15', '2026-09-15');
        expect(from?.toISOString()).toBe('2026-09-15T00:00:00.000Z');
        expect(to?.toISOString()).toBe('2026-09-16T00:00:00.000Z');
    });

    it('null first_day draws an open-ended-left range', () => {
        const { from, to } = inclusiveDaysToDrawingRange(null, '2026-09-30');
        expect(from).toBeNull();
        expect(to?.toISOString()).toBe('2026-10-01T00:00:00.000Z');
    });

    it('null last_day draws an open-ended-right range', () => {
        const { from, to } = inclusiveDaysToDrawingRange('2026-09-01', null);
        expect(from?.toISOString()).toBe('2026-09-01T00:00:00.000Z');
        expect(to).toBeNull();
    });

    it('both null draws a fully open-ended range', () => {
        const { from, to } = inclusiveDaysToDrawingRange(null, null);
        expect(from).toBeNull();
        expect(to).toBeNull();
    });

    it('crosses a month boundary correctly (30 Sep -> 1 Oct)', () => {
        const { to } = inclusiveDaysToDrawingRange('2026-09-01', '2026-09-30');
        expect(to?.getUTCMonth()).toBe(9); // October (0-indexed)
        expect(to?.getUTCDate()).toBe(1);
    });

    it('crosses a leap-year February boundary correctly (29 Feb 2028 -> 1 Mar 2028)', () => {
        const { to } = inclusiveDaysToDrawingRange('2028-02-01', '2028-02-29');
        expect(to?.toISOString()).toBe('2028-03-01T00:00:00.000Z');
    });

    it('crosses a non-leap-year February boundary correctly (28 Feb 2026 -> 1 Mar 2026)', () => {
        const { to } = inclusiveDaysToDrawingRange('2026-02-01', '2026-02-28');
        expect(to?.toISOString()).toBe('2026-03-01T00:00:00.000Z');
    });

    it('crosses a year boundary correctly (31 Dec -> 1 Jan)', () => {
        const { to } = inclusiveDaysToDrawingRange('2026-12-01', '2026-12-31');
        expect(to?.toISOString()).toBe('2027-01-01T00:00:00.000Z');
    });
});

describe('drawingRangeToInclusiveDays', () => {
    it('is the exact inverse of inclusiveDaysToDrawingRange (round-trip)', () => {
        const cases: [string | null, string | null][] = [
            ['2026-09-01', '2026-09-30'],
            ['2026-09-15', '2026-09-15'],
            [null, '2026-09-30'],
            ['2026-09-01', null],
            [null, null],
            ['2028-02-01', '2028-02-29'],
            ['2026-12-01', '2026-12-31'],
        ];
        for (const [first_day, last_day] of cases) {
            const drawing = inclusiveDaysToDrawingRange(first_day, last_day);
            const roundTripped = drawingRangeToInclusiveDays(drawing.from, drawing.to);
            expect(roundTripped).toEqual({ first_day, last_day });
        }
    });

    it('converts a bar ending at the start of 1 Oct back to last_day 30 Sep', () => {
        const { last_day } = drawingRangeToInclusiveDays(new Date('2026-09-01T00:00:00Z'), new Date('2026-10-01T00:00:00Z'));
        expect(last_day).toBe('2026-09-30');
    });

    it('a one-day-wide drawing range converts to first_day === last_day', () => {
        const { first_day, last_day } = drawingRangeToInclusiveDays(new Date('2026-09-15T00:00:00Z'), new Date('2026-09-16T00:00:00Z'));
        expect(first_day).toBe(last_day);
        expect(first_day).toBe('2026-09-15');
    });
});

describe('shiftDay', () => {
    it('steps across a month boundary in both directions', () => {
        expect(shiftDay('2026-09-30', 1)).toBe('2026-10-01');
        expect(shiftDay('2026-10-01', -1)).toBe('2026-09-30');
    });

    it('steps across a year boundary and a leap day', () => {
        expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
        expect(shiftDay('2028-03-01', -1)).toBe('2028-02-29');
    });

    it('is not affected by a DST transition (a UTC day is always 24h)', () => {
        expect(shiftDay('2026-03-28', 1)).toBe('2026-03-29');
        expect(shiftDay('2026-03-29', 1)).toBe('2026-03-30');
        expect(shiftDay('2026-10-24', 2)).toBe('2026-10-26');
    });

    it('a zero step returns the same day', () => {
        expect(shiftDay('2026-09-15', 0)).toBe('2026-09-15');
    });
});
