import { dayToUtcDate } from './timelineDays';

/** ~1 month in ms — used for window padding (approximate; visual only). */
const APPROX_MONTH_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Compute the visible window for a TimelineTable from the calendar days of the
 * periods it will draw (`null`/`undefined` = open-ended, ignored).
 *
 * The window spans the earliest to the latest given day, is always extended
 * ~6 months past `now` so there is canvas for upcoming periods, and gets ~1
 * month of padding at both ends so bars are not flush against the edges. With
 * no days at all it runs from 1 January of `now`'s year to the future floor.
 *
 * `now` is a parameter so callers with a server-provided "today" can anchor the
 * window to it.
 *
 * @public
 */
export function computeTimelineWindow(days: Array<string | null | undefined>, now: Date): { start: Date; end: Date } {
    const times = days.filter((day): day is string => !!day).map(day => dayToUtcDate(day).getTime());

    const futureFloor = now.getTime() + APPROX_MONTH_MS * 6;

    if (times.length === 0) {
        return { start: new Date(`${now.getFullYear()}-01-01`), end: new Date(futureFloor) };
    }

    return {
        start: new Date(Math.min(...times) - APPROX_MONTH_MS),
        end: new Date(Math.max(...times, futureFloor) + APPROX_MONTH_MS),
    };
}
