import type { TimelineBucket, TimelineBucketPart, TimelineBucketReading, TimelinePeriod, TimelineRecurrence } from './timeline';
import { shiftDay, utcDateToDay } from './timelineDays';

/**
 * Calendar buckets for a recurrence, and what a row holds over each one.
 *
 * A row drawn by recurrence shows one cell per month, quarter or year; these
 * functions decide the cells and read a row's periods into them. They know
 * nothing about how a bucket is labelled or drawn.
 */

const MONTHS_PER_QUARTER = 3;

/**
 * The ordered buckets of `recurrence` from the start of `firstYear` to the end
 * of `lastYear`, both included.
 *
 * @public
 */
export function timelineBuckets(recurrence: TimelineRecurrence, firstYear: number, lastYear: number): TimelineBucket[] {
    if (lastYear < firstYear) {
        throw new RangeError(`lastYear (${lastYear}) is before firstYear (${firstYear})`);
    }

    const buckets: TimelineBucket[] = [];

    for (let year = firstYear; year <= lastYear; year++) {
        buckets.push(...bucketsOfYear(recurrence, year));
    }

    return buckets;
}

/**
 * Read a row's periods over one bucket. The periods are assumed not to overlap.
 *
 * @public
 */
export function readTimelineBucket<V>(periods: readonly TimelinePeriod<V>[], bucket: TimelineBucket): TimelineBucketReading<V> {
    const overlapping = periods
        .filter(
            period =>
                (period.first_day === null || period.first_day <= bucket.last_day) &&
                (period.last_day === null || period.last_day >= bucket.first_day),
        )
        .sort(byFirstDay);

    const [earliest] = overlapping;

    if (earliest === undefined) {
        return { kind: 'empty' };
    }

    if (
        overlapping.length === 1 &&
        (earliest.first_day === null || earliest.first_day <= bucket.first_day) &&
        (earliest.last_day === null || earliest.last_day >= bucket.last_day)
    ) {
        return { kind: 'single', period: earliest };
    }

    const parts: TimelineBucketPart<V>[] = [];
    // The first day of the bucket not yet accounted for by a part.
    let uncovered = bucket.first_day;

    for (const period of overlapping) {
        const first = period.first_day === null || period.first_day < bucket.first_day ? bucket.first_day : period.first_day;
        const last = period.last_day === null || period.last_day > bucket.last_day ? bucket.last_day : period.last_day;

        if (first > uncovered) {
            parts.push({ first_day: uncovered, last_day: shiftDay(first, -1), value: null });
        }

        parts.push({ first_day: first, last_day: last, value: period.value });
        uncovered = shiftDay(last, 1);
    }

    if (uncovered <= bucket.last_day) {
        parts.push({ first_day: uncovered, last_day: bucket.last_day, value: null });
    }

    return { kind: 'several', parts };
}

function bucketsOfYear(recurrence: TimelineRecurrence, year: number): TimelineBucket[] {
    const yearKey = String(year).padStart(4, '0');

    switch (recurrence) {
        case 'monthly':
            return range(1, 12).map(month => ({
                recurrence,
                key: `${yearKey}-${String(month).padStart(2, '0')}`,
                year,
                month,
                first_day: firstDayOfMonth(year, month),
                last_day: lastDayOfMonth(year, month),
            }));
        case 'quarterly':
            return range(1, 4).map(quarter => ({
                recurrence,
                key: `${yearKey}-Q${quarter}`,
                year,
                quarter,
                first_day: firstDayOfMonth(year, (quarter - 1) * MONTHS_PER_QUARTER + 1),
                last_day: lastDayOfMonth(year, quarter * MONTHS_PER_QUARTER),
            }));
        case 'yearly':
            return [
                {
                    recurrence,
                    key: yearKey,
                    year,
                    first_day: firstDayOfMonth(year, 1),
                    last_day: lastDayOfMonth(year, 12),
                },
            ];
    }
}

/** The whole numbers `from`..`to`, both included. */
function range(from: number, to: number): number[] {
    return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

/** `month` is 1-based. */
function firstDayOfMonth(year: number, month: number): string {
    return utcDateToDay(new Date(Date.UTC(year, month - 1, 1)));
}

/** `month` is 1-based; day 0 of the following month is this month's last day. */
function lastDayOfMonth(year: number, month: number): string {
    return utcDateToDay(new Date(Date.UTC(year, month, 0)));
}

/** Order periods by first day, an open start first. */
function byFirstDay<V>(a: TimelinePeriod<V>, b: TimelinePeriod<V>): number {
    if (a.first_day === b.first_day) {
        return 0;
    }

    if (a.first_day === null) {
        return -1;
    }

    if (b.first_day === null) {
        return 1;
    }

    return a.first_day < b.first_day ? -1 : 1;
}
