/**
 * Pure layout for PeriodGrid: which years the grid spans, what each row draws in
 * them, and where a label sits in the part of a cell the viewer can see. No Vue,
 * no DOM, so tests assert it without layout geometry.
 *
 */
import type {
    TimelineBucket,
    TimelineBucketPart,
    TimelineBucketReading,
    TimelinePeriod,
    TimelineRecurrence,
    TimelineScale,
} from '../../lib/timeline';
import { readTimelineBucket, timelineBuckets } from '../../lib/timelineBuckets';
import { calendarSpan } from '../../lib/timelineCalendarScale';
import { shiftDay } from '../../lib/timelineDays';

/** Pixels per year on the grid's axis. */
export const PERIOD_GRID_YEAR_WIDTH = 720;

/** Width of the fixed left column holding the row labels. */
export const PERIOD_GRID_LABEL_WIDTH = 248;

/** Gap between a cell and its bucket edge, so neighbouring cells read apart. */
const CELL_INSET = 2;

/**
 * One row of the grid: a value over time, read at its own recurrence.
 *
 * @public
 */
export type PeriodGridRow<V> = {
    /** Stable identity of the row. */
    key: string;
    /** The row's name; the default row label and the row's accessible name. */
    label?: string;
    /** How often the value is read: one cell per month, quarter or year. */
    recurrence: TimelineRecurrence;
    /** The stored values, as inclusive days (`null` = open-ended). Must not overlap. */
    periods: TimelinePeriod<V>[];
    /**
     * How a value is typed into the editors: `number` asks for a decimal keypad
     * and right-aligns the figures; parsing stays the page's (`parseValue`).
     * Defaults to `text`.
     */
    input?: 'number' | 'text';
};

/**
 * Where a row's changes badge sits: `below` the label (a row label of one
 * line), or `beside` it at the right end of the label's line (a row label that
 * already takes two lines, such as an avatar with a name and a subtitle).
 *
 * @public
 */
export type PeriodGridRowBadgePlacement = 'below' | 'beside';

type PeriodGridCell = {
    key: string;
    /** Pixel offset of the cell's left edge from the start of the grid's first year. */
    left: number;
    width: number;
};

/**
 * One value over a run of buckets, drawn as one bar. `openStart`/`openEnd` mean
 * the value runs on past the grid's first/last year.
 *
 * @public
 */
export type PeriodGridValueCell<V> = PeriodGridCell & {
    kind: 'value';
    period: TimelinePeriod<V>;
    openStart: boolean;
    openEnd: boolean;
};

/**
 * A bucket holding more than one value, or a value and a gap.
 *
 * @public
 */
export type PeriodGridSeveralCell<V> = PeriodGridCell & {
    kind: 'several';
    bucket: TimelineBucket;
    parts: TimelineBucketPart<V>[];
};

/**
 * A run of buckets with no value between two stored ones. `first_day`/`last_day`
 * are the whole gap, which may start or end inside a neighbouring bucket.
 *
 * @public
 */
export type PeriodGridEmptyCell = PeriodGridCell & {
    kind: 'empty';
    first_day: string | null;
    last_day: string | null;
};

/**
 * What a row draws: bars, several-value cells and "No value" cells, left to
 * right. Buckets before the row's first value or after its last draw nothing.
 *
 * @public
 */
export type PeriodGridCellLayout<V> = PeriodGridValueCell<V> | PeriodGridSeveralCell<V> | PeriodGridEmptyCell;

/**
 * The whole years the grid spans: a year before the earliest stored day (or
 * before today's year, when that is earlier), through at least next year and a
 * year past the latest stored day. `extraPast`/`extraFuture` add years at
 * either end as the viewer scrolls towards them.
 *
 * @public
 */
export function periodGridYears(
    rows: readonly PeriodGridRow<unknown>[],
    today: string,
    extraPast = 0,
    extraFuture = 0,
): { firstYear: number; lastYear: number } {
    const todayYear = yearOf(today);
    const years = rows.flatMap(row => row.periods.flatMap(period => [period.first_day, period.last_day].filter(isDay).map(yearOf)));

    return {
        firstYear: Math.min(todayYear, ...years) - 1 - extraPast,
        lastYear: Math.max(todayYear, ...years) + 1 + extraFuture,
    };
}

/**
 * Lay out one row over the years `firstYear`..`lastYear` on `scale`.
 *
 * Consecutive buckets covered by the same period merge into one value cell;
 * consecutive empty buckets between stored values merge into one empty cell; a
 * bucket holding several values is a cell of its own.
 *
 * @public
 */
export function layoutPeriodGridRow<V>(row: PeriodGridRow<V>, firstYear: number, lastYear: number, scale: TimelineScale): PeriodGridCellLayout<V>[] {
    const buckets = timelineBuckets(row.recurrence, firstYear, lastYear);
    const readings = buckets.map(bucket => readTimelineBucket(row.periods, bucket));
    const span = storedSpan(row.periods);
    const cells: PeriodGridCellLayout<V>[] = [];

    let i = 0;

    while (i < buckets.length) {
        const bucket = buckets[i]!;
        const reading = readings[i]!;

        if (reading.kind === 'several') {
            const { x0, x1 } = calendarSpan(scale, bucket.first_day, bucket.last_day);
            cells.push({
                kind: 'several',
                key: `several|${bucket.key}`,
                left: x0 + CELL_INSET,
                width: x1 - x0 - 2 * CELL_INSET,
                bucket,
                parts: reading.parts,
            });
            i++;
            continue;
        }

        if (reading.kind === 'empty' && !insideSpan(bucket, span)) {
            i++;
            continue;
        }

        // Extend the run while the next bucket reads the same.
        let j = i;

        while (j + 1 < buckets.length && sameRun(reading, readings[j + 1]!, buckets[j + 1]!, span)) {
            j++;
        }

        const last = buckets[j]!;
        const { x0, x1 } = calendarSpan(scale, bucket.first_day, last.last_day);

        if (reading.kind === 'single') {
            const { period } = reading;
            const openStart = i === 0 && (period.first_day === null || period.first_day < bucket.first_day);
            const openEnd = j === buckets.length - 1 && (period.last_day === null || period.last_day > last.last_day);
            const left = x0 + (openStart ? 0 : CELL_INSET);
            const right = x1 - (openEnd ? 0 : CELL_INSET);

            cells.push({ kind: 'value', key: `value|${bucket.key}`, left, width: right - left, period, openStart, openEnd });
        } else {
            cells.push({
                kind: 'empty',
                key: `empty|${bucket.key}`,
                left: x0 + CELL_INSET,
                width: x1 - x0 - 2 * CELL_INSET,
                ...gapAround(row.periods, bucket.first_day, last.last_day),
            });
        }

        i = j + 1;
    }

    return cells;
}

/**
 * A vertical line across the rows: at a year boundary (strongest), a quarter
 * boundary, or between months (faintest). `x` is from the start of the first year.
 *
 * @public
 */
export type PeriodGridLine = {
    key: string;
    x: number;
    kind: 'year' | 'quarter' | 'month';
};

/**
 * The lines across the rows for the years `firstYear`..`lastYear`: one at every
 * month boundary except the grid's left edge.
 *
 * @public
 */
export function periodGridLines(firstYear: number, lastYear: number, yearWidth: number): PeriodGridLine[] {
    const lines: PeriodGridLine[] = [];

    for (let year = firstYear; year <= lastYear; year++) {
        for (let month = 0; month < 12; month++) {
            const x = (year - firstYear) * yearWidth + (month * yearWidth) / 12;

            if (x === 0) {
                continue;
            }

            lines.push({ key: `${year}-${month + 1}`, x, kind: month === 0 ? 'year' : month % 3 === 0 ? 'quarter' : 'month' });
        }
    }

    return lines;
}

/**
 * The part of the lane a cell lays its label out against: `start`..`end`, in
 * lane pixels.
 *
 * @public
 */
export type PeriodGridView = { start: number; end: number };

/** What every cell outside the view gets — always the same object, so it never changes. */
const OUT_OF_VIEW: PeriodGridView = Object.freeze({ start: 0, end: 0 });

/**
 * The view a cell should lay its label out against: the live view when the cell
 * is (partly) in it, else one fixed out-of-view value. Scrolling then changes
 * only the cells in view, however long the grid. An empty view (not measured
 * yet) puts every cell out of view, which centres every label in its cell.
 *
 * @public
 */
export function periodGridCellView(cell: { left: number; width: number }, viewStart: number, viewEnd: number): PeriodGridView {
    const inView = viewEnd > viewStart && cell.left < viewEnd && cell.left + cell.width > viewStart;

    return inView ? { start: viewStart, end: viewEnd } : OUT_OF_VIEW;
}

/**
 * Where a label of `textWidth` pixels is centred in a cell, relative to the
 * cell's left edge: in the middle of the part of the cell inside the view
 * `viewStart`..`viewEnd`, kept far enough from the cell's edges that the label
 * stays whole. With no part of the cell in view (or no view measured yet) the
 * label sits in the cell's middle.
 *
 * @public
 */
export function periodGridLabelCenter(left: number, width: number, viewStart: number, viewEnd: number, textWidth: number): number {
    const center = visibleCellPart(left, width, viewStart, viewEnd).center;
    const half = Math.min(width / 2, textWidth / 2);

    return Math.max(half, Math.min(width - half, center));
}

/**
 * The part of a cell inside the view: its width, and its middle relative to the
 * cell's left edge. A cell entirely out of view (or no view measured yet) counts
 * as wholly visible.
 *
 * @public
 */
export function visibleCellPart(left: number, width: number, viewStart: number, viewEnd: number): { width: number; center: number } {
    const from = Math.max(left, viewStart);
    const to = Math.min(left + width, viewEnd);
    const visible = Math.max(0, to - from);

    if (visible === 0) {
        return { width, center: width / 2 };
    }

    return { width: visible, center: (from + to) / 2 - left };
}

type StoredSpan = { first: string | null; last: string | null } | null;

/** The days from a row's first stored value to its last (`null` = open), or null with nothing stored. */
function storedSpan(periods: readonly TimelinePeriod<unknown>[]): StoredSpan {
    if (periods.length === 0) {
        return null;
    }

    const firsts = periods.map(period => period.first_day);
    const lasts = periods
        .map(period => period.last_day)
        .filter(isDay)
        .sort();

    return {
        first: firsts.includes(null) ? null : firsts.filter(isDay).sort()[0]!,
        last: lasts.length < periods.length ? null : lasts[lasts.length - 1]!,
    };
}

function insideSpan(bucket: TimelineBucket, span: StoredSpan): boolean {
    if (span === null) {
        return false;
    }

    return (span.first === null || bucket.last_day >= span.first) && (span.last === null || bucket.first_day <= span.last);
}

/** Whether `next` continues the run that `reading` starts. */
function sameRun<V>(reading: TimelineBucketReading<V>, next: TimelineBucketReading<V>, nextBucket: TimelineBucket, span: StoredSpan): boolean {
    if (reading.kind === 'single') {
        return next.kind === 'single' && next.period === reading.period;
    }

    return next.kind === 'empty' && insideSpan(nextBucket, span);
}

/** The gap of no value around the days `from`..`to`: from the day after the previous value to the day before the next. */
function gapAround(periods: readonly TimelinePeriod<unknown>[], from: string, to: string): { first_day: string | null; last_day: string | null } {
    const before = periods
        .map(period => period.last_day)
        .filter((day): day is string => isDay(day) && day < from)
        .sort();
    const previous = before[before.length - 1];
    const next = periods
        .map(period => period.first_day)
        .filter((day): day is string => isDay(day) && day > to)
        .sort()[0];

    return {
        first_day: previous === undefined ? null : shiftDay(previous, 1),
        last_day: next === undefined ? null : shiftDay(next, -1),
    };
}

function isDay(day: string | null): day is string {
    return day !== null;
}

function yearOf(day: string): number {
    return Number(day.slice(0, 4));
}
