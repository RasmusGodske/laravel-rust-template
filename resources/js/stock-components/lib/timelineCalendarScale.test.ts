import { describe, expect, it } from 'vitest';
import { calendarSpan, createTimelineCalendarScale } from './timelineCalendarScale';

const utc = (day: string) => new Date(`${day}T00:00:00Z`);

describe('createTimelineCalendarScale', () => {
    const scale = createTimelineCalendarScale(2025, 2026, 720);

    it('covers the whole years, a fixed width each', () => {
        expect(scale.start.toISOString()).toBe('2025-01-01T00:00:00.000Z');
        expect(scale.end.toISOString()).toBe('2027-01-01T00:00:00.000Z');
        expect(scale.width).toBe(1440);
    });

    it('gives every month a twelfth of a year, whatever its number of days', () => {
        expect(scale.x(utc('2025-02-01'))).toBe(60);
        expect(scale.x(utc('2025-03-01'))).toBe(120);
        expect(scale.x(utc('2026-01-01'))).toBe(720);
    });

    it('spreads days evenly within their month', () => {
        // 16 Feb 2025 is 15 of February's 28 days in.
        expect(scale.x(utc('2025-02-16'))).toBeCloseTo(60 + (15 / 28) * 60);
    });

    it('extrapolates a year at a time outside the years', () => {
        expect(scale.x(utc('2024-01-01'))).toBe(-720);
        expect(scale.x(utc('2027-07-01'))).toBe(1440 + 360);
    });

    it('maps pixels back to dates', () => {
        expect(scale.date(0).toISOString()).toBe('2025-01-01T00:00:00.000Z');
        expect(scale.date(780).toISOString()).toBe('2026-02-01T00:00:00.000Z');
        expect(scale.date(scale.x(utc('2026-08-17'))).toISOString()).toBe('2026-08-17T00:00:00.000Z');
    });

    it('refuses a last year before the first', () => {
        expect(() => createTimelineCalendarScale(2026, 2025, 720)).toThrow(RangeError);
    });
});

describe('calendarSpan', () => {
    const scale = createTimelineCalendarScale(2026, 2026, 720);

    it('covers inclusive days up to the start of the day after the last', () => {
        expect(calendarSpan(scale, '2026-01-01', '2026-03-31')).toEqual({ x0: 0, x1: 180 });
        expect(calendarSpan(scale, '2026-12-01', '2026-12-31')).toEqual({ x0: 660, x1: 720 });
    });
});
