/**
 * The timeline stack's public boundary speaks inclusive calendar days
 * (`first_day` / `last_day`, `'YYYY-MM-DD'` strings, `null` = open-ended).
 * Internally, drag/snap/overlap/clipping math stays half-open drawing
 * coordinates (`from`/`to` instants, a bar stops AT `to`).
 */

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Parse an inclusive calendar-day string as UTC midnight. Constructing from an
 * explicit `Z` offset (rather than letting the runtime apply the local
 * timezone) keeps day arithmetic safe across DST — a UTC day is always exactly
 * 24h, so `+ ONE_DAY_MS` never lands on the wrong side of a DST transition.
 *
 * @public
 */
export function dayToUtcDate(day: string): Date {
    return new Date(`${day}T00:00:00Z`);
}

/**
 * Format a UTC-midnight Date back to its `'YYYY-MM-DD'` calendar-day string.
 *
 * @public
 */
export function utcDateToDay(date: Date): string {
    return date.toISOString().split('T')[0]!;
}

/**
 * Convert an inclusive `first_day`/`last_day` pair to the half-open drawing
 * range the stack's internal math operates on: `to` is the start of the day
 * AFTER `last_day`, so a bar for `last_day` visually covers the whole day.
 *
 * @public
 */
export function inclusiveDaysToDrawingRange(first_day: string | null, last_day: string | null): { from: Date | null; to: Date | null } {
    return {
        from: first_day ? dayToUtcDate(first_day) : null,
        to: last_day ? new Date(dayToUtcDate(last_day).getTime() + ONE_DAY_MS) : null,
    };
}

/**
 * The inverse of {@link inclusiveDaysToDrawingRange}: convert a half-open
 * drawing range back to the inclusive `first_day`/`last_day` pair.
 *
 * @public
 */
export function drawingRangeToInclusiveDays(from: Date | null, to: Date | null): { first_day: string | null; last_day: string | null } {
    return {
        first_day: from ? utcDateToDay(from) : null,
        last_day: to ? utcDateToDay(new Date(to.getTime() - ONE_DAY_MS)) : null,
    };
}

/**
 * Step an inclusive calendar-day string by a whole number of days
 * (`'2026-09-30'` + 1 → `'2026-10-01'`). UTC arithmetic, so it is DST-safe and
 * independent of the viewer's timezone. This is day *stepping* for callers that
 * reason in calendar days (e.g. "the previous period ends the day before");
 * it is separate from the drawing conversion above.
 *
 * @public
 */
export function shiftDay(day: string, days: number): string {
    return utcDateToDay(new Date(dayToUtcDate(day).getTime() + days * ONE_DAY_MS));
}
