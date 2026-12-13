import type { TimelineChange, TimelinePeriod } from './timeline';
import { shiftDay } from './timelineDays';

/**
 * Applying and comparing timeline changes, in the stack's inclusive-day shape
 * (`timeline.ts`).
 *
 * The rules are the backend's for saving the same changes, so an unsaved
 * preview built here is what will be stored:
 *
 * - a change writes its value to exactly `first_day`..`last_day`; a null end is open
 * - a null value clears the span to a gap
 * - nothing outside the span changes
 * - later changes win
 * - touching periods with equal values merge, anywhere in the history
 *
 * Both test suites run the cases in `tests/Fixtures/PeriodChanges/cases.json`,
 * which keeps the two sides in step.
 *
 * Values are opaque and compared with `===`. They are primitives in practice (a
 * number or a string), and a row's values share one type, so `12` and `'12'`
 * never meet. The backend compares string forms instead, because its request
 * values always arrive as strings.
 *
 * Periods are assumed not to overlap. Results are plain periods (days and
 * value only); presentation fields such as `tone` and `label` are the caller's
 * to recompute.
 */

type DaySpan = { first_day: string | null; last_day: string | null };

type Stretch<V> = DaySpan & { value: V | null };

/**
 * Apply one change to a row's periods.
 *
 * @public
 */
export function applyTimelineChange<V>(periods: readonly TimelinePeriod<V>[], change: TimelineChange<V>): TimelinePeriod<V>[] {
    return applyTimelineChanges(periods, [change]);
}

/**
 * Apply a list of changes to a row's periods, in order: where two changes
 * cover the same day, the later one wins.
 *
 * @public
 */
export function applyTimelineChanges<V>(periods: readonly TimelinePeriod<V>[], changes: readonly TimelineChange<V>[]): TimelinePeriod<V>[] {
    const stretches = stretchesStartingOn(cutDays([...periods, ...changes])).map((stretch): Stretch<V> => ({
        ...stretch,
        value: valueAfterChanges(periods, changes, stretch.first_day),
    }));

    return joinEqualRuns(stretches).flatMap(stretch =>
        stretch.value === null ? [] : [{ first_day: stretch.first_day, last_day: stretch.last_day, value: stretch.value }],
    );
}

/**
 * The ordered changes that turn `before` into `after` while touching the fewest
 * days: one per run of consecutive differing days that become the same new
 * value (`null` where `after` holds nothing).
 *
 * The inverse of applying: `applyTimelineChanges(before, diff)` gives `after`,
 * with touching equal periods merged.
 *
 * @public
 */
export function diffTimelinePeriods<V>(before: readonly TimelinePeriod<V>[], after: readonly TimelinePeriod<V>[]): TimelineChange<V>[] {
    const changes: TimelineChange<V>[] = [];

    for (const stretch of stretchesStartingOn(cutDays([...before, ...after]))) {
        const value = valueAt(after, stretch.first_day);

        if (valueAt(before, stretch.first_day) === value) {
            continue;
        }

        const previous = changes.at(-1);

        if (previous !== undefined && previous.value === value && touches(previous, stretch)) {
            changes[changes.length - 1] = { ...previous, last_day: stretch.last_day };
            continue;
        }

        changes.push({ ...stretch, value });
    }

    return changes;
}

/**
 * The days on which a new stretch can begin: every span's first day, and the
 * day after every span's last day. Sorted, without repeats.
 */
function cutDays(spans: readonly DaySpan[]): string[] {
    const days = new Set<string>();

    for (const span of spans) {
        if (span.first_day !== null) {
            days.add(span.first_day);
        }

        if (span.last_day !== null) {
            days.add(shiftDay(span.last_day, 1));
        }
    }

    return [...days].sort();
}

/**
 * Split all of time into consecutive stretches, one starting on each cut day,
 * plus one open stretch before the first. Because every span boundary is a cut,
 * each stretch lies wholly inside or wholly outside each span, so its first day
 * speaks for all of it.
 */
function stretchesStartingOn(cuts: readonly string[]): DaySpan[] {
    const first = cuts[0];

    if (first === undefined) {
        return [{ first_day: null, last_day: null }];
    }

    return [
        { first_day: null, last_day: shiftDay(first, -1) },
        ...cuts.map((day, i) => {
            const next = cuts[i + 1];

            return { first_day: day, last_day: next === undefined ? null : shiftDay(next, -1) };
        }),
    ];
}

/** Whether `span` contains `day`, where a null `day` is the start of time. */
function covers(span: DaySpan, day: string | null): boolean {
    const startsByDay = span.first_day === null || (day !== null && day >= span.first_day);
    const lastsThroughDay = span.last_day === null || day === null || day <= span.last_day;

    return startsByDay && lastsThroughDay;
}

/** Whether `next` begins on the day after `span` ends. */
function touches(span: DaySpan, next: DaySpan): boolean {
    return span.last_day !== null && next.first_day !== null && shiftDay(span.last_day, 1) === next.first_day;
}

/** The value stored on `day`, or null when no period covers it. */
function valueAt<V>(periods: readonly TimelinePeriod<V>[], day: string | null): V | null {
    const period = periods.find(candidate => covers(candidate, day));

    return period === undefined ? null : period.value;
}

/** The value on `day` once `changes` are applied: the last change covering it wins. */
function valueAfterChanges<V>(periods: readonly TimelinePeriod<V>[], changes: readonly TimelineChange<V>[], day: string | null): V | null {
    const change = changes.findLast(candidate => covers(candidate, day));

    return change === undefined ? valueAt(periods, day) : change.value;
}

/**
 * Join consecutive stretches holding the same value (gaps included). The
 * stretches must already be contiguous, as `stretchesStartingOn` makes them.
 */
function joinEqualRuns<V>(stretches: readonly Stretch<V>[]): Stretch<V>[] {
    const joined: Stretch<V>[] = [];

    for (const stretch of stretches) {
        const previous = joined.at(-1);

        if (previous !== undefined && previous.value === stretch.value) {
            joined[joined.length - 1] = { ...previous, last_day: stretch.last_day };
            continue;
        }

        joined.push(stretch);
    }

    return joined;
}
