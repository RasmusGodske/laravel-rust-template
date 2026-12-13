/**
 * Pure decisions behind PeriodGrid's sideways scrolling: where it opens, where
 * the Today button goes, and when a year is added at either end. The Vue
 * composable only applies them to the viewport.
 *
 */
import { PERIOD_GRID_YEAR_WIDTH } from './periodGridLayout';

/** How close (px) to either end of the scroll range the grid adds a year there. */
const GROW_EDGE = 240;

/** The most years the grid adds at either end. */
export const PERIOD_GRID_MAX_EXTRA_YEARS = 40;

/** How far (px) of the year before today's stays in view when the grid opens. */
const OPEN_LEAD = 60;

/**
 * Where the grid opens: today's year at the left, with a little of the year
 * before it in view. `todayYearX` is the lane x of 1 January of today's year.
 *
 * @public
 */
export function periodGridOpeningScroll(todayYearX: number): number {
    return Math.max(0, todayYearX - OPEN_LEAD);
}

/**
 * Where the Today button scrolls: today in the middle of the lanes in view.
 *
 * @public
 */
export function periodGridTodayScroll(todayX: number, laneWidth: number): number {
    return Math.max(0, todayX - laneWidth / 2);
}

/**
 * The viewport and the years already added at either end.
 *
 * @public
 */
export type PeriodGridScrollState = {
    scrollLeft: number;
    clientWidth: number;
    scrollWidth: number;
    extraPast: number;
    extraFuture: number;
};

/**
 * Whether scrolling to here adds a year: one in the future when the view is
 * near the right end, one in the past when it is near the left end, each up to
 * PERIOD_GRID_MAX_EXTRA_YEARS. Adding a past year moves everything a year to
 * the right, so `shift` is how far to scroll to keep the view still. An
 * unmeasured viewport (width 0) adds nothing.
 *
 * @public
 */
export function periodGridGrowth(state: PeriodGridScrollState): { extraPast: number; extraFuture: number; shift: number } {
    const growth = { extraPast: state.extraPast, extraFuture: state.extraFuture, shift: 0 };

    if (state.clientWidth === 0) {
        return growth;
    }

    if (state.scrollLeft + state.clientWidth > state.scrollWidth - GROW_EDGE && state.extraFuture < PERIOD_GRID_MAX_EXTRA_YEARS) {
        growth.extraFuture++;
    }

    if (state.scrollLeft < GROW_EDGE && state.extraPast < PERIOD_GRID_MAX_EXTRA_YEARS) {
        growth.extraPast++;
        growth.shift = PERIOD_GRID_YEAR_WIDTH;
    }

    return growth;
}

/** How far (px) of the lanes in view a stepped-to change's start must clear the right edge by. */
const REVEAL_LEAD = 80;

/**
 * Where to scroll so a change the changes bar stepped to is in view, starting a
 * little in from the left; null when its start is already well in view, so
 * stepping through changes on screen doesn't move the grid. `x0` is the
 * change's start and `viewStart`/`viewEnd` the lanes in view, in lane pixels.
 *
 * @public
 */
export function periodGridRevealScroll(x0: number, viewStart: number, viewEnd: number): number | null {
    if (viewEnd > viewStart && x0 >= viewStart && x0 <= viewEnd - REVEAL_LEAD) {
        return null;
    }

    return Math.max(0, x0 - REVEAL_LEAD);
}
