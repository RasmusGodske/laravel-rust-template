/**
 * Pure layout for TimelineAxis's calendar mode (`yearWidth` set): year labels
 * over month labels on a fixed width per year, plus where today falls. No Vue,
 * no DOM, so tests can assert it without layout geometry.
 *
 */
import type { TimelineScale } from '../../lib/timeline';
import { createTimelineCalendarScale } from '../../lib/timelineCalendarScale';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Below this many pixels per month the month labels no longer fit, so none are drawn. */
const MIN_MONTH_LABEL_WIDTH = 24;

export interface CalendarAxisYear {
    year: number;
    x: number;
    width: number;
    /** The year `today` falls in. */
    current: boolean;
}

export interface CalendarAxisMonth {
    key: string;
    label: string;
    x: number;
    width: number;
    /** The month `today` falls in. */
    current: boolean;
}

export interface CalendarAxis {
    /** The month-uniform scale the axis is laid out on. */
    scale: TimelineScale;
    /** The axis's full width: every year at `yearWidth`. */
    width: number;
    years: CalendarAxisYear[];
    months: CalendarAxisMonth[];
    /** Pixel x of the start of `today`, or null when unset or outside the years. */
    todayX: number | null;
}

/**
 * Lay out the whole years that `start`..`end` touch (an `end` of 1 January
 * counts as the end of the year before it) at `yearWidth` pixels each.
 *
 * `today` is an inclusive day (`YYYY-MM-DD`); it marks its year and month as
 * current and places the today dot.
 */
export function computeCalendarAxis(start: Date, end: Date, yearWidth: number, today?: string): CalendarAxis {
    const firstYear = start.getUTCFullYear();
    const lastYear = Math.max(firstYear, new Date(end.getTime() - 1).getUTCFullYear());
    const scale = createTimelineCalendarScale(firstYear, lastYear, yearWidth);
    const monthWidth = yearWidth / 12;

    const todayYear = today ? Number(today.slice(0, 4)) : null;
    const todayMonth = today ? Number(today.slice(5, 7)) - 1 : null;

    const years: CalendarAxisYear[] = [];
    const months: CalendarAxisMonth[] = [];

    for (let year = firstYear; year <= lastYear; year++) {
        const x = (year - firstYear) * yearWidth;
        years.push({ year, x, width: yearWidth, current: year === todayYear });

        if (monthWidth < MIN_MONTH_LABEL_WIDTH) {
            continue;
        }

        MONTH_LABELS.forEach((label, month) => {
            months.push({
                key: `${year}-${month + 1}`,
                label,
                x: x + month * monthWidth,
                width: monthWidth,
                current: year === todayYear && month === todayMonth,
            });
        });
    }

    let todayX: number | null = null;

    if (today) {
        const x = scale.x(new Date(`${today}T00:00:00Z`));
        todayX = x >= 0 && x < scale.width ? x : null;
    }

    return { scale, width: scale.width, years, months, todayX };
}
