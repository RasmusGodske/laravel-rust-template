/**
 * Shared type contract for the timeline component family.
 *
 * All timeline components and utils import from this single module — never
 * redefine these types locally.
 */

/**
 * A single period in a timeline — a value that is active between two
 * inclusive calendar days. Either boundary may be null to represent an
 * open-ended period (null first_day = began before recorded history; null
 * last_day = no known end date).
 *
 * This is the stack's PUBLIC boundary type — callers never add or subtract a
 * day; the one conversion to drawing coordinates (a bar for `last_day` ends at
 * the start of the day after it) lives inside the stack — see
 * `timelineDays.ts`.
 *
 * @public
 */
export type TimelinePeriod<V> = {
    first_day: string | null;
    last_day: string | null;
    value: V;
    /**
     * Optional fill for a read-only timeline where the consumer already knows
     * each period's state. Ignored in diff mode, where `changeKind` colours the bar.
     */
    tone?: PeriodTone;
    /** Optional accessible name for the period's bar (e.g. "Sales, 1 Sep – 30 Sep"). */
    label?: string;
};

/**
 * The state a period is drawn in: `current` (running today), `scheduled`
 * (starts later), `past` (already ended), or `editing` (an unsaved or
 * in-progress period the consumer is drawing as a live preview).
 *
 * @public
 */
export type PeriodTone = 'current' | 'scheduled' | 'past' | 'editing';

/**
 * One change to a timeline: write `value` to exactly the inclusive days
 * `first_day`..`last_day`, and touch nothing outside them.
 *
 * - `first_day: null` = since forever; `last_day: null` = open forward.
 * - `value: null` clears the span to a gap. Whatever was there before resumes
 *   after `last_day`, because only the span itself changes.
 *
 * Applied with `applyTimelineChange` (`timelineChanges.ts`), which mirrors the
 * backend's rules for saving the same change, so a preview drawn from it
 * matches what is stored.
 *
 * @public
 */
export type TimelineChange<V> = {
    first_day: string | null;
    last_day: string | null;
    value: V | null;
};

/**
 * How often a timeline row's value is read: one bucket per calendar month,
 * quarter or year.
 *
 * @public
 */
export type TimelineRecurrence = 'monthly' | 'quarterly' | 'yearly';

/**
 * One calendar bucket of a recurrence — a month, a quarter or a year — as
 * inclusive calendar days. `key` is stable across renders (`'2026-03'`,
 * `'2026-Q1'`, `'2026'`); `month` and `quarter` are 1-based. Labels are left to
 * the component that draws the bucket.
 *
 * Built by `timelineBuckets` (`timelineBuckets.ts`).
 *
 * @public
 */
export type TimelineBucket = {
    key: string;
    first_day: string;
    last_day: string;
    year: number;
} & ({ recurrence: 'monthly'; month: number } | { recurrence: 'quarterly'; quarter: number } | { recurrence: 'yearly' });

/**
 * A stretch of days inside one bucket and the value stored over it; `null`
 * means nothing is stored there.
 *
 * @public
 */
export type TimelineBucketPart<V> = {
    first_day: string;
    last_day: string;
    value: V | null;
};

/**
 * What a row holds over one bucket:
 *
 * - `empty`: no period touches the bucket.
 * - `single`: one period covers the whole bucket; `period` is that period as
 *   given (its days may reach past the bucket).
 * - `several`: anything else. `parts` cover the bucket from its first to its
 *   last day in order, with the stretches holding no value as `null` parts.
 *
 * Built by `readTimelineBucket` (`timelineBuckets.ts`).
 *
 * @public
 */
export type TimelineBucketReading<V> =
    { kind: 'empty' } | { kind: 'single'; period: TimelinePeriod<V> } | { kind: 'several'; parts: TimelineBucketPart<V>[] };

/**
 * The kind of change a segment represents when comparing a before/after
 * timeline pair. Used by TimelineLane to drive diff rendering.
 *
 * @public
 */
export type ChangeKind = 'unchanged' | 'added' | 'removed' | 'truncated' | 'value-changed';

/**
 * A pure time↔pixel mapping for a fixed viewport.
 *
 * Produced by `createTimelineScale`; consumed by TimelineLane and TimelineAxis.
 * The scale is immutable — create a new one when the window or width changes.
 *
 * @public
 */
export type TimelineScale = {
    /** Convert a date to a pixel offset within the viewport. Extrapolates linearly out-of-range. */
    x(date: Date): number;
    /** Convert a pixel offset back to a date. Extrapolates linearly out-of-range. */
    date(px: number): Date;
    /** The left edge of the visible window. */
    start: Date;
    /** The right edge of the visible window. */
    end: Date;
    /** The pixel width of the viewport. */
    width: number;
};
