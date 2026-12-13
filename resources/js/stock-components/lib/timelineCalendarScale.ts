/**
 * A calendar time↔pixel scale: every year is the same width and every month a
 * twelfth of it, whatever its number of days.
 *
 * Where `createTimelineScale` stretches a window over a measured width (time is
 * linear), this scale fixes the width per year and lets the window grow, so a
 * parent can scroll it sideways. Month boundaries land on whole twelfths of a
 * year, which keeps monthly, quarterly and yearly cells the same width as their
 * labels on the axis. Days within a month are spread evenly across it.
 *
 */
import type { TimelineScale } from './timeline';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS_PER_YEAR = 12;

/**
 * A scale over the whole years `firstYear`..`lastYear` (both included), each
 * `yearWidth` pixels wide. `start` is 1 January of `firstYear`, `end` is
 * 1 January of the year after `lastYear`, and `width` covers them all. Dates
 * outside the years extrapolate, a year at a time.
 *
 * @public
 */
export function createTimelineCalendarScale(firstYear: number, lastYear: number, yearWidth: number): TimelineScale {
    if (lastYear < firstYear) {
        throw new RangeError(`lastYear (${lastYear}) is before firstYear (${firstYear})`);
    }

    const monthWidth = yearWidth / MONTHS_PER_YEAR;

    return {
        start: new Date(Date.UTC(firstYear, 0, 1)),
        end: new Date(Date.UTC(lastYear + 1, 0, 1)),
        width: (lastYear - firstYear + 1) * yearWidth,

        x(date: Date): number {
            const year = date.getUTCFullYear();
            const month = date.getUTCMonth();
            const monthStart = Date.UTC(year, month, 1);
            const monthLength = Date.UTC(year, month + 1, 1) - monthStart;

            return (year - firstYear) * yearWidth + (month + (date.getTime() - monthStart) / monthLength) * monthWidth;
        },

        date(px: number): Date {
            if (yearWidth <= 0) {
                return new Date(Date.UTC(firstYear, 0, 1));
            }

            const months = px / monthWidth;
            const wholeMonths = Math.floor(months);
            const monthStart = Date.UTC(firstYear, wholeMonths, 1);
            const monthLength = Date.UTC(firstYear, wholeMonths + 1, 1) - monthStart;

            return new Date(monthStart + (months - wholeMonths) * monthLength);
        },
    };
}

/**
 * The pixel span a run of inclusive days covers on `scale`: from the start of
 * `firstDay` to the start of the day after `lastDay`.
 *
 * @public
 */
export function calendarSpan(scale: TimelineScale, firstDay: string, lastDay: string): { x0: number; x1: number } {
    return {
        x0: scale.x(new Date(`${firstDay}T00:00:00Z`)),
        x1: scale.x(new Date(new Date(`${lastDay}T00:00:00Z`).getTime() + ONE_DAY_MS)),
    };
}
