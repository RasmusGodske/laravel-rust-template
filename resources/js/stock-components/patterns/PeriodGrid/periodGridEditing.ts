/**
 * Pure decisions behind editing a PeriodGrid: the unsaved changes and the rows
 * they make, the range an editor covers and how gestures move it, and the words
 * the editor, the changes bar and the review list show. No Vue, no DOM, so the
 * tests assert every gesture's outcome without layout geometry.
 *
 * Edits never touch the given rows. The grid keeps a list of changes, always the
 * minimal one: apply them to the saved periods, then diff the result against the
 * saved periods (`lib/timelineChanges.ts`, the backend's rules). Editing a value
 * back to what is saved therefore removes its change.
 *
 * A range is whole buckets of the row's recurrence, as inclusive days; `null`
 * means "No start date" / "No end date". Ranges are days rather than bucket
 * indexes so they survive the grid adding a year on the left.
 *
 */
import type { TimelineBucket, TimelineBucketPart, TimelineChange, TimelinePeriod, TimelineRecurrence, TimelineScale } from '../../lib/timeline';
import { timelineBuckets } from '../../lib/timelineBuckets';
import { applyTimelineChanges, diffTimelinePeriods } from '../../lib/timelineChanges';
import { calendarSpan } from '../../lib/timelineCalendarScale';
import { shiftDay } from '../../lib/timelineDays';
import type { PeriodGridRow } from './periodGridLayout';
import { periodGridBucketLabel, periodGridDayText } from './periodGridText';

/**
 * One unsaved change to one row: write `value` to exactly `first_day`..`last_day`
 * (`null` days are open; a `null` value clears the span to no value).
 *
 * @public
 */
export type PeriodGridChange<V> = TimelineChange<V> & {
    rowKey: string;
};

/**
 * What a page's parser makes of the text typed into an editor: a value, or why
 * the text isn't one.
 *
 * @public
 */
export type PeriodGridParsedValue<V> = { ok: true; value: V } | { ok: false; message: string };

/**
 * Turns the (trimmed, non-empty) text typed for a row into a value.
 *
 * @public
 */
export type PeriodGridValueParser<V> = (text: string, row: PeriodGridRow<V>) => PeriodGridParsedValue<V>;

/**
 * Inclusive days a change or an editor covers; `null` is open.
 *
 * @public
 */
export type PeriodGridRange = {
    first_day: string | null;
    last_day: string | null;
};

/**
 * A bucket of a row and where it sits in the lane.
 *
 * @public
 */
export type PeriodGridBucket = TimelineBucket & {
    x0: number;
    x1: number;
};

/** Select value standing for "No start date". */
const PERIOD_GRID_NO_START = 'start';

/** Select value standing for "No end date". */
const PERIOD_GRID_NO_END = 'end';

/** How close (px) to an edge of the view a dragged handle scrolls the grid. */
const AUTOSCROLL_EDGE = 48;

/** How far (px) the grid scrolls per frame while a handle is held near an edge. */
const AUTOSCROLL_STEP = 12;

const GRAIN: Record<TimelineRecurrence, string> = { monthly: 'month', quarterly: 'quarter', yearly: 'year' };

/**
 * The grid's default parser: the text as it is. Fine for text rows; pages with
 * number rows pass their own.
 *
 * @public
 */
export function parsePeriodGridText<V>(text: string): PeriodGridParsedValue<V> {
    return { ok: true, value: text as V };
}

/**
 * A row's changes, in the order given.
 *
 * @public
 */
export function periodGridRowChanges<V>(changes: readonly PeriodGridChange<V>[], rowKey: string): PeriodGridChange<V>[] {
    return changes.filter(change => change.rowKey === rowKey);
}

/**
 * A row's periods with its changes applied. Periods the changes leave as they
 * were are the given objects, so a page's own fields on them (`tone`, `label`)
 * survive.
 *
 * @public
 */
export function periodGridEditedPeriods<V>(periods: readonly TimelinePeriod<V>[], changes: readonly TimelineChange<V>[]): TimelinePeriod<V>[] {
    if (changes.length === 0) {
        return [...periods];
    }

    return applyTimelineChanges(periods, changes).map(
        edited =>
            periods.find(saved => saved.first_day === edited.first_day && saved.last_day === edited.last_day && saved.value === edited.value) ??
            edited,
    );
}

/**
 * The minimal changes that turn the rows' saved periods into the periods `changes`
 * make: one per run of days that end up with a different value. Ordered by row,
 * then by day. Changes naming no row are dropped.
 *
 * @public
 */
export function normalizePeriodGridChanges<V>(rows: readonly PeriodGridRow<V>[], changes: readonly PeriodGridChange<V>[]): PeriodGridChange<V>[] {
    return rows.flatMap(row => {
        const own = periodGridRowChanges(changes, row.key);

        if (own.length === 0) {
            return [];
        }

        return diffTimelinePeriods(row.periods, applyTimelineChanges(row.periods, own)).map(change => ({
            rowKey: row.key,
            first_day: change.first_day,
            last_day: change.last_day,
            value: change.value,
        }));
    });
}

/**
 * Whether two change lists are the same, change by change.
 *
 * @public
 */
export function samePeriodGridChanges<V>(a: readonly PeriodGridChange<V>[], b: readonly PeriodGridChange<V>[]): boolean {
    return (
        a.length === b.length &&
        a.every(
            (change, i) =>
                change.rowKey === b[i]!.rowKey &&
                change.first_day === b[i]!.first_day &&
                change.last_day === b[i]!.last_day &&
                change.value === b[i]!.value,
        )
    );
}

/**
 * Make one edit to a row: write `edits` (in order) on top of the changes so far,
 * and return the new minimal list.
 *
 * @public
 */
export function editPeriodGrid<V>(
    rows: readonly PeriodGridRow<V>[],
    changes: readonly PeriodGridChange<V>[],
    rowKey: string,
    edits: readonly TimelineChange<V>[],
): PeriodGridChange<V>[] {
    return normalizePeriodGridChanges(rows, [...changes, ...edits.map(edit => ({ ...edit, rowKey }))]);
}

/**
 * The order the changes bar steps through the changes: by first day (an open
 * start first), then by row. Returns indexes into `changes`.
 *
 * @public
 */
export function periodGridChangeOrder<V>(rows: readonly PeriodGridRow<V>[], changes: readonly PeriodGridChange<V>[]): number[] {
    const rowIndex = (key: string) => rows.findIndex(row => row.key === key);

    return changes
        .map((_, i) => i)
        .sort((a, b) => {
            const dayA = changes[a]!.first_day ?? '';
            const dayB = changes[b]!.first_day ?? '';

            if (dayA !== dayB) {
                return dayA < dayB ? -1 : 1;
            }

            return rowIndex(changes[a]!.rowKey) - rowIndex(changes[b]!.rowKey);
        });
}

/**
 * The buckets of a recurrence over the grid's years, with their place in the
 * lane.
 *
 * @public
 */
export function periodGridBuckets(recurrence: TimelineRecurrence, firstYear: number, lastYear: number, scale: TimelineScale): PeriodGridBucket[] {
    return timelineBuckets(recurrence, firstYear, lastYear).map(bucket => ({
        ...bucket,
        ...calendarSpan(scale, bucket.first_day, bucket.last_day),
    }));
}

/**
 * The index of the bucket under lane pixel `x`; left of the first bucket is the
 * first, right of the last is the last.
 *
 * @public
 */
export function periodGridBucketAt(buckets: readonly PeriodGridBucket[], x: number): number {
    const index = buckets.findIndex(bucket => x >= bucket.x0 && x < bucket.x1);

    if (index >= 0) {
        return index;
    }

    return buckets.length > 0 && x < buckets[0]!.x0 ? 0 : buckets.length - 1;
}

/**
 * The index of the bucket holding `day`, or -1 when the day is outside the grid.
 *
 * @public
 */
export function periodGridBucketOf(buckets: readonly TimelineBucket[], day: string): number {
    return buckets.findIndex(bucket => bucket.first_day <= day && day <= bucket.last_day);
}

/**
 * The range from bucket `a` to bucket `b`, in either order (a click, or a drag).
 *
 * @public
 */
export function periodGridRangeBetween(buckets: readonly TimelineBucket[], a: number, b: number): PeriodGridRange {
    return {
        first_day: buckets[Math.min(a, b)]!.first_day,
        last_day: buckets[Math.max(a, b)]!.last_day,
    };
}

/**
 * Shift-click on `bucket` while an editor covers `range`: a bucket before the
 * range moves its start there; any other moves its end there.
 *
 * @public
 */
export function extendPeriodGridRange(range: PeriodGridRange, bucket: TimelineBucket): PeriodGridRange {
    if (range.first_day !== null && bucket.first_day < range.first_day) {
        return { first_day: bucket.first_day, last_day: range.last_day };
    }

    return { first_day: range.first_day, last_day: bucket.last_day };
}

/**
 * Drag an end of `range` to bucket `index`. An end never passes the bucket the
 * other end is in.
 *
 * @public
 */
export function resizePeriodGridRange(
    range: PeriodGridRange,
    side: 'start' | 'end',
    buckets: readonly TimelineBucket[],
    index: number,
): PeriodGridRange {
    const bucket = buckets[index]!;

    if (side === 'start') {
        const endBucket = range.last_day === null ? null : buckets[periodGridBucketOf(buckets, range.last_day)];
        const first = endBucket && bucket.first_day > endBucket.first_day ? endBucket.first_day : bucket.first_day;

        return { first_day: first, last_day: range.last_day };
    }

    const startBucket = range.first_day === null ? null : buckets[periodGridBucketOf(buckets, range.first_day)];
    const last = startBucket && bucket.last_day < startBucket.last_day ? startBucket.last_day : bucket.last_day;

    return { first_day: range.first_day, last_day: last };
}

/**
 * Double-click on a value: the whole buckets its period covers. An open end
 * stays open. Null when the period doesn't cover one whole bucket.
 *
 * @public
 */
export function periodGridWholePeriodRange(period: TimelinePeriod<unknown>, recurrence: TimelineRecurrence): PeriodGridRange | null {
    const first = period.first_day === null ? null : bucketStartingOnOrAfter(recurrence, period.first_day);
    const last = period.last_day === null ? null : bucketEndingOnOrBefore(recurrence, period.last_day);

    if (first !== null && last !== null && first > last) {
        return null;
    }

    return { first_day: first, last_day: last };
}

/**
 * The options of the From select: "No start date", then every bucket.
 *
 * @public
 */
export function periodGridFromOptions(buckets: readonly TimelineBucket[]): { value: string; label: string }[] {
    return [
        { value: PERIOD_GRID_NO_START, label: 'No start date' },
        ...buckets.map(bucket => ({ value: bucket.first_day, label: periodGridBucketLabel(bucket) })),
    ];
}

/**
 * The options of the Until select: every bucket from the one `first_day` is in,
 * then "No end date".
 *
 * @public
 */
export function periodGridUntilOptions(buckets: readonly TimelineBucket[], first_day: string | null): { value: string; label: string }[] {
    return [
        ...buckets
            .filter(bucket => first_day === null || bucket.last_day >= first_day)
            .map(bucket => ({ value: bucket.last_day, label: periodGridBucketLabel(bucket) })),
        { value: PERIOD_GRID_NO_END, label: 'No end date' },
    ];
}

/**
 * Pick a From option. A start past the end moves the end to the start's bucket.
 *
 * @public
 */
export function setPeriodGridRangeStart(range: PeriodGridRange, buckets: readonly TimelineBucket[], value: string): PeriodGridRange {
    const first = value === PERIOD_GRID_NO_START ? null : value;

    if (first !== null && range.last_day !== null && range.last_day < first) {
        const bucket = buckets[periodGridBucketOf(buckets, first)];

        return { first_day: first, last_day: bucket ? bucket.last_day : range.last_day };
    }

    return { first_day: first, last_day: range.last_day };
}

/**
 * Pick an Until option.
 *
 * @public
 */
export function setPeriodGridRangeEnd(range: PeriodGridRange, value: string): PeriodGridRange {
    return { first_day: range.first_day, last_day: value === PERIOD_GRID_NO_END ? null : value };
}

/**
 * The select value standing for a range's start or end.
 *
 * @public
 */
export function periodGridRangeValues(range: PeriodGridRange): { from: string; until: string } {
    return {
        from: range.first_day ?? PERIOD_GRID_NO_START,
        until: range.last_day ?? PERIOD_GRID_NO_END,
    };
}

/**
 * How many values starting later than the range's start the range swallows
 * ("Replaces 2 later values").
 *
 * @public
 */
export function periodGridReplacedCount(periods: readonly TimelinePeriod<unknown>[], range: PeriodGridRange): number {
    return periods.filter(
        period =>
            period.first_day !== null &&
            (range.first_day === null || period.first_day > range.first_day) &&
            (range.last_day === null || period.first_day <= range.last_day),
    ).length;
}

/**
 * Whether anything is stored somewhere in the range (so Clear has something to clear).
 *
 * @public
 */
export function periodGridStoredWithin(periods: readonly TimelinePeriod<unknown>[], range: PeriodGridRange): boolean {
    return periods.some(period => overlaps(period, range));
}

/**
 * Whether any change touches the range.
 *
 * @public
 */
export function periodGridChangedWithin(changes: readonly PeriodGridRange[], range: PeriodGridRange): boolean {
    return changes.some(change => overlaps(change, range));
}

/**
 * The values over a range, left to right without repeats, a gap as "No value":
 * "6.000 / 6.500", "No value / 8.000".
 *
 * @public
 */
export function periodGridValuesOver<V>(periods: readonly TimelinePeriod<V>[], range: PeriodGridRange, format: (value: V) => string): string {
    const inRange = periods.filter(period => overlaps(period, range)).sort((a, b) => compareStart(a.first_day, b.first_day));
    const values: (V | null)[] = [];
    // The first day not yet accounted for; null while at the start of time.
    let uncovered: string | null = range.first_day;
    let open = range.first_day === null;

    for (const period of inRange) {
        const startsLater = period.first_day !== null && (open || (uncovered !== null && period.first_day > uncovered));

        if (startsLater) {
            values.push(null);
        }

        values.push(period.value);
        open = false;
        uncovered = period.last_day === null ? null : shiftDay(period.last_day, 1);

        if (period.last_day === null) {
            break;
        }
    }

    const last = inRange[inRange.length - 1];
    const endsEarly = inRange.length === 0 || (last!.last_day !== null && (range.last_day === null || last!.last_day < range.last_day));

    if (endsEarly) {
        values.push(null);
    }

    const distinct = values.filter((value, i) => values.indexOf(value) === i);

    return distinct.map(value => (value === null ? 'No value' : format(value))).join(' / ');
}

/**
 * A range in words, at the row's recurrence: "Jul 2026 – Sep 2026", "Q3 2026",
 * "From Oct 2026, no end date", "Until Jun 2026", "All dates". A day off a
 * bucket boundary reads as a date ("15 Apr 2026").
 *
 * @public
 */
export function periodGridRangeLabel(recurrence: TimelineRecurrence, range: PeriodGridRange): string {
    const { first_day: first, last_day: last } = range;

    if (last === null) {
        return first === null ? 'All dates' : `From ${startLabel(recurrence, first)}, no end date`;
    }

    if (first === null) {
        return `Until ${endLabel(recurrence, last)}`;
    }

    const start = startLabel(recurrence, first);
    const end = endLabel(recurrence, last);

    return start === end ? start : `${start} – ${end}`;
}

/**
 * The "Whole month" / "Whole quarter" / "Whole year" line of the several-values editor.
 *
 * @public
 */
export function periodGridWholeBucketLabel(recurrence: TimelineRecurrence): string {
    return `Whole ${GRAIN[recurrence]}`;
}

/**
 * One part of a bucket in the several-values editor and the text typed for it.
 *
 * @public
 */
export type PeriodGridPartDraft<V> = {
    part: TimelineBucketPart<V>;
    text: string;
};

/**
 * What the several-values editor's drafts amount to: the edits (parts whose
 * text is a different value) and, per draft, why its text isn't a value. An
 * emptied part is left as it was.
 *
 * @public
 */
export function periodGridPartEdits<V>(
    drafts: readonly PeriodGridPartDraft<V>[],
    parse: (text: string) => PeriodGridParsedValue<V>,
): { edits: TimelineChange<V>[]; problems: (string | null)[] } {
    const edits: TimelineChange<V>[] = [];
    const problems = drafts.map(({ part, text }) => {
        const trimmed = text.trim();

        if (trimmed === '') {
            return null;
        }

        const parsed = parse(trimmed);

        if (!parsed.ok) {
            return parsed.message;
        }

        if (parsed.value !== part.value) {
            edits.push({ first_day: part.first_day, last_day: part.last_day, value: parsed.value });
        }

        return null;
    });

    return { edits, problems };
}

/**
 * The distinct values in a bucket's parts, left to right (the "Whole month"
 * buttons).
 *
 * @public
 */
export function periodGridPartValues<V>(parts: readonly TimelineBucketPart<V>[]): V[] {
    const values: V[] = [];

    for (const part of parts) {
        if (part.value !== null && !values.includes(part.value)) {
            values.push(part.value);
        }
    }

    return values;
}

/**
 * Where a range sits in the lane, clipped to the grid: an open start from the
 * grid's left edge, an open end to its right edge.
 *
 * @public
 */
export function periodGridRangeSpan(range: PeriodGridRange, scale: TimelineScale): { x0: number; x1: number } {
    const x0 = range.first_day === null ? 0 : calendarSpan(scale, range.first_day, range.first_day).x0;
    const x1 = range.last_day === null ? scale.width : calendarSpan(scale, range.last_day, range.last_day).x1;

    return { x0: Math.max(0, Math.min(scale.width, x0)), x1: Math.max(0, Math.min(scale.width, x1)) };
}

/**
 * The months any change touches within the grid's years, with their middle in
 * lane pixels — the axis marks a dot under each.
 *
 * @public
 */
export function periodGridChangedMonths(
    changes: readonly PeriodGridRange[],
    firstYear: number,
    lastYear: number,
    yearWidth: number,
): { key: string; x: number }[] {
    const marked = new Map<string, number>();
    const monthWidth = yearWidth / 12;

    for (let year = firstYear; year <= lastYear; year++) {
        for (let month = 1; month <= 12; month++) {
            const key = `${year}-${String(month).padStart(2, '0')}`;
            const span = {
                first_day: `${key}-01`,
                last_day: shiftDay(month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, '0')}-01`, -1),
            };

            if (changes.some(change => overlaps(change, span))) {
                marked.set(key, (year - firstYear) * yearWidth + (month - 0.5) * monthWidth);
            }
        }
    }

    return [...marked].map(([key, x]) => ({ key, x }));
}

/**
 * How far to scroll the view this frame while a handle is held at lane-relative
 * `pointerX` (viewport pixels): back near the left edge, on near the right one.
 *
 * @public
 */
export function periodGridAutoscroll(pointerX: number, viewLeft: number, viewRight: number): number {
    if (pointerX < viewLeft + AUTOSCROLL_EDGE) {
        return -AUTOSCROLL_STEP;
    }

    if (pointerX > viewRight - AUTOSCROLL_EDGE) {
        return AUTOSCROLL_STEP;
    }

    return 0;
}

/**
 * "Was …" (when showing the edited values) or "Will be …" (when showing the
 * saved ones) for a hover card on a span the changes touch; null when none does.
 *
 * @public
 */
export function periodGridChangeNote<V>(
    saved: readonly TimelinePeriod<V>[],
    edited: readonly TimelinePeriod<V>[],
    changes: readonly PeriodGridRange[],
    span: PeriodGridRange,
    showing: 'before' | 'after',
    format: (value: V) => string,
): string | null {
    const touching = changes.filter(change => overlaps(change, span));

    if (touching.length === 0) {
        return null;
    }

    const first = touching.map(change => change.first_day);
    const last = touching.map(change => change.last_day);
    const range = {
        first_day: latest(span.first_day, first.includes(null) ? null : first.sort()[0]!),
        last_day: earliest(span.last_day, last.includes(null) ? null : last.sort()[last.length - 1]!),
    };

    return showing === 'after' ? `Was ${periodGridValuesOver(saved, range, format)}` : `Will be ${periodGridValuesOver(edited, range, format)}`;
}

/** Whether two inclusive spans share a day; `null` days are open. */
function overlaps(a: PeriodGridRange, b: PeriodGridRange): boolean {
    return (
        (a.first_day === null || b.last_day === null || a.first_day <= b.last_day) &&
        (a.last_day === null || b.first_day === null || a.last_day >= b.first_day)
    );
}

/** Order two starts, an open start first. */
function compareStart(a: string | null, b: string | null): number {
    if (a === b) {
        return 0;
    }

    if (a === null) {
        return -1;
    }

    if (b === null) {
        return 1;
    }

    return a < b ? -1 : 1;
}

/** The later of two starts, an open start being the earliest. */
function latest(a: string | null, b: string | null): string | null {
    if (a === null) {
        return b;
    }

    return b === null || a > b ? a : b;
}

/** The earlier of two ends, an open end being the latest. */
function earliest(a: string | null, b: string | null): string | null {
    if (a === null) {
        return b;
    }

    return b === null || a < b ? a : b;
}

/** The first day of the first bucket starting on or after `day`. */
function bucketStartingOnOrAfter(recurrence: TimelineRecurrence, day: string): string {
    const year = Number(day.slice(0, 4));

    return timelineBuckets(recurrence, year, year + 1).find(bucket => bucket.first_day >= day)!.first_day;
}

/** The last day of the last bucket ending on or before `day`. */
function bucketEndingOnOrBefore(recurrence: TimelineRecurrence, day: string): string {
    const year = Number(day.slice(0, 4));

    return timelineBuckets(recurrence, year - 1, year)
        .filter(bucket => bucket.last_day <= day)
        .pop()!.last_day;
}

/** A range's start in words: the bucket when it starts one, else the date. */
function startLabel(recurrence: TimelineRecurrence, day: string): string {
    const year = Number(day.slice(0, 4));
    const bucket = timelineBuckets(recurrence, year, year).find(candidate => candidate.first_day === day);

    if (bucket) {
        return periodGridBucketLabel(bucket);
    }

    const month = timelineBuckets('monthly', year, year).find(candidate => candidate.first_day === day);

    return month ? periodGridBucketLabel(month) : periodGridDayText(day);
}

/** A range's end in words: the bucket when it ends one, else the date. */
function endLabel(recurrence: TimelineRecurrence, day: string): string {
    const year = Number(day.slice(0, 4));
    const bucket = timelineBuckets(recurrence, year, year).find(candidate => candidate.last_day === day);

    if (bucket) {
        return periodGridBucketLabel(bucket);
    }

    const month = timelineBuckets('monthly', year, year).find(candidate => candidate.last_day === day);

    return month ? periodGridBucketLabel(month) : periodGridDayText(day);
}
