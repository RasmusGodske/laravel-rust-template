import { describe, expect, it } from 'vitest';
import { PERIOD_GRID_YEAR_WIDTH } from './periodGridLayout';
import {
    PERIOD_GRID_MAX_EXTRA_YEARS,
    periodGridGrowth,
    periodGridRevealScroll,
    periodGridOpeningScroll,
    periodGridTodayScroll,
    type PeriodGridScrollState,
} from './periodGridScroll';

// A viewport 900px wide over a 2880px grid (four years), nothing added yet.
const middle: PeriodGridScrollState = { scrollLeft: 1000, clientWidth: 900, scrollWidth: 2880, extraPast: 0, extraFuture: 0 };

describe('where the grid scrolls', () => {
    it("opens with today's year at the left and a little of the year before", () => {
        expect(periodGridOpeningScroll(720)).toBe(660);
        expect(periodGridOpeningScroll(0)).toBe(0);
    });

    it('puts today in the middle of the lanes for the Today button', () => {
        expect(periodGridTodayScroll(1500, 900)).toBe(1050);
        expect(periodGridTodayScroll(100, 900)).toBe(0);
    });
});

describe('periodGridGrowth', () => {
    it('adds nothing away from the edges', () => {
        expect(periodGridGrowth(middle)).toEqual({ extraPast: 0, extraFuture: 0, shift: 0 });
    });

    it('adds a future year near the right end', () => {
        expect(periodGridGrowth({ ...middle, scrollLeft: 1800 })).toEqual({ extraPast: 0, extraFuture: 1, shift: 0 });
    });

    it('adds a past year near the left end and shifts the view a year to keep it still', () => {
        expect(periodGridGrowth({ ...middle, scrollLeft: 100 })).toEqual({
            extraPast: 1,
            extraFuture: 0,
            shift: PERIOD_GRID_YEAR_WIDTH,
        });
    });

    it('stops adding years at the cap', () => {
        const capped = { extraPast: PERIOD_GRID_MAX_EXTRA_YEARS, extraFuture: PERIOD_GRID_MAX_EXTRA_YEARS };
        expect(periodGridGrowth({ ...middle, ...capped, scrollLeft: 0, scrollWidth: 900 })).toEqual({ ...capped, shift: 0 });
    });

    it('adds nothing while the viewport is unmeasured', () => {
        expect(periodGridGrowth({ ...middle, scrollLeft: 0, clientWidth: 0 })).toEqual({ extraPast: 0, extraFuture: 0, shift: 0 });
    });
});

describe('periodGridRevealScroll', () => {
    it('leaves a change whose start is well in view where it is', () => {
        expect(periodGridRevealScroll(500, 300, 1200)).toBeNull();
    });

    it('scrolls a change out of view to just right of the labels', () => {
        expect(periodGridRevealScroll(2000, 300, 1200)).toBe(1920);
        expect(periodGridRevealScroll(100, 300, 1200)).toBe(20);
        expect(periodGridRevealScroll(1150, 300, 1200)).toBe(1070);
    });

    it('scrolls when nothing is measured yet', () => {
        expect(periodGridRevealScroll(40, 0, 0)).toBe(0);
    });
});
