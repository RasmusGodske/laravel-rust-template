/**
 * TimelineLane pure helpers — framework-neutral, fully unit-testable.
 *
 * All geometry, clipping, adjacency, and diff logic lives here. The Vue
 * component calls these functions and passes explicit inputs so happy-dom's
 * zero-geometry limitation is irrelevant for the important behaviour tests.
 *
 * diff classification (changeKind) lives in the lane.
 * windowing / clipping lives in the lane.
 */

import type { TimelinePeriod, ChangeKind, TimelineScale } from '@/stock-components/lib/timeline';
import { inclusiveDaysToDrawingRange } from '@/stock-components/lib/timelineDays';

/** Sentinel "forever" bounds for a null (open-ended) drawing-range edge. */
const MIN_DATE = new Date(-8_640_000_000_000_000);
const MAX_DATE = new Date(8_640_000_000_000_000);

// ── Clipped segment ───────────────────────────────────────────────────────────

/**
 * A period clipped to a visible [start, end] window, with rendering metadata.
 *
 * `continuesStart` / `continuesEnd` — the period's real boundary lies outside
 * the visible window (or is open-ended) so the rendered edge is flat/faded to
 * signal the value continues beyond what is visible.
 *
 * `original` carries the inclusive-day period as given — the same public
 * boundary type `TimelinePeriod` speaks, so a `#period` slot consumer sees
 * `first_day`/`last_day`, never a drawing-coordinate Date.
 */
export interface ClippedSegment<V> {
    /** The period's true (pre-clip) boundaries — used for adjacency + diff. */
    original: TimelinePeriod<V>;
    /** Pixel offset of the left rendered edge. */
    x: number;
    /** Pixel width of the rendered segment. */
    width: number;
    /** True when the period starts before (or at the left window edge). */
    continuesStart: boolean;
    /** True when the period ends after (or at the right window edge, or is open-ended). */
    continuesEnd: boolean;
    /** Change classification when a before/after diff is active. */
    changeKind: ChangeKind;
}

// ── Clipping ─────────────────────────────────────────────────────────────────

/**
 * Clip a set of periods to a [windowStart, windowEnd] viewport, converting
 * each visible period into pixel geometry using the provided scale.
 *
 * Only periods that overlap with the window are included. A period overlaps
 * when its effective start is before windowEnd AND its effective end is after
 * windowStart (treating null boundaries as ±∞).
 *
 * Each segment renders as its own rounded bar; the lane no longer squares
 * adjacent edges, so adjacency is not computed here.
 *
 * @param periods  - The full (unclipped) period array.
 * @param scale    - Pixel scale for the visible window.
 * @param changeKindFn - Maps each period to its ChangeKind.
 */
function clipPeriodsToWindow<V>(
    periods: TimelinePeriod<V>[],
    scale: TimelineScale,
    changeKindFn: (period: TimelinePeriod<V>) => ChangeKind,
): ClippedSegment<V>[] {
    const windowStart = scale.start;
    const windowEnd = scale.end;

    // Each period's inclusive first_day/last_day converted once to the
    // half-open drawing range the geometry math below operates on.
    const withDrawingRange = periods.map(p => ({
        period: p,
        ...inclusiveDaysToDrawingRange(p.first_day, p.last_day),
    }));

    // Filter to overlapping periods, preserving original order.
    const visible = withDrawingRange.filter(({ from, to }) => {
        const effStart = from ?? MIN_DATE;
        const effEnd = to ?? MAX_DATE;
        return effStart < windowEnd && effEnd > windowStart;
    });

    const segments: ClippedSegment<V>[] = visible.map(({ period, from, to }) => {
        const effStart = from ?? MIN_DATE;
        const effEnd = to ?? MAX_DATE;

        const continuesStart = effStart <= windowStart;
        const continuesEnd = effEnd >= windowEnd;

        // Clamp to window boundaries for rendering.
        const clampedStart = continuesStart ? windowStart : effStart;
        const clampedEnd = continuesEnd ? windowEnd : effEnd;

        const xLeft = scale.x(clampedStart);
        const xRight = scale.x(clampedEnd);

        return {
            original: period,
            x: xLeft,
            width: Math.max(0, xRight - xLeft),
            continuesStart,
            continuesEnd,
            changeKind: changeKindFn(period),
        };
    });

    return segments;
}

// ── Diff classification ───────────────────────────────────────────────────────

/**
 * Classify a single `after` segment against a set of `before` periods to
 * determine its ChangeKind.
 *
 * Rules (in priority order):
 * 1. No `before` array provided → all segments are `unchanged`.
 * 2. No overlapping `before` period → segment is `added`.
 * 3. Overlapping `before` period with same time boundaries but different value → `value-changed`.
 * 4. Overlapping `before` period with same boundaries and same value → `unchanged`.
 * 5. Overlapping `before` period whose boundaries differ (truncated window) → `truncated`.
 *
 * Value equality is via `JSON.stringify` (structural comparison, sufficient for
 * primitive values and plain objects).
 *
 * @param afterPeriod - The segment from the `after` array being classified.
 * @param before      - The full `before` array (or undefined if no diff).
 */
export function classifyChangeKind<V>(afterPeriod: TimelinePeriod<V>, before: TimelinePeriod<V>[] | undefined): ChangeKind {
    if (before === undefined) return 'unchanged';

    // Find an overlapping before period. Overlap is a numeric-range question,
    // so both sides convert to drawing coordinates via the shared helper —
    // this file does no day arithmetic of its own.
    const afterRange = inclusiveDaysToDrawingRange(afterPeriod.first_day, afterPeriod.last_day);
    const afterStart = afterRange.from?.getTime() ?? -Infinity;
    const afterEnd = afterRange.to?.getTime() ?? Infinity;

    const overlapping = before.find(b => {
        const bRange = inclusiveDaysToDrawingRange(b.first_day, b.last_day);
        const bStart = bRange.from?.getTime() ?? -Infinity;
        const bEnd = bRange.to?.getTime() ?? Infinity;
        return bStart < afterEnd && bEnd > afterStart;
    });

    if (!overlapping) return 'added';

    // Overlapping found — compare boundaries (the inclusive strings compare
    // directly; no conversion needed) and value.
    const boundariesMatch = overlapping.first_day === afterPeriod.first_day && overlapping.last_day === afterPeriod.last_day;

    if (boundariesMatch) {
        // Same interval — compare value.
        const valuesMatch = JSON.stringify(overlapping.value) === JSON.stringify(afterPeriod.value);
        return valuesMatch ? 'unchanged' : 'value-changed';
    }

    // Boundaries differ → truncated (the interval changed, e.g. shortened).
    return 'truncated';
}

/**
 * Compute the segments to render for a TimelineLane.
 *
 * When `after` is provided, renders `after` segments classified against
 * `before`; also includes `before`-only segments marked as `removed`.
 * When `after` is omitted, renders `before` segments all as `unchanged`.
 *
 * @param before - The before periods.
 * @param after  - The after periods (undefined = no diff; show before as-is).
 * @param scale  - Pixel scale for the visible window.
 */
export function computeLaneSegments<V>(
    before: TimelinePeriod<V>[],
    after: TimelinePeriod<V>[] | undefined,
    scale: TimelineScale,
): ClippedSegment<V>[] {
    if (after === undefined) {
        // No diff — render before as unchanged.
        return clipPeriodsToWindow(before, scale, () => 'unchanged');
    }

    // Diff mode: render after segments classified, plus before-only as removed.
    const afterSegments = clipPeriodsToWindow(after, scale, p => classifyChangeKind(p, before));

    // Find before periods with no overlap in after (removed periods).
    const afterTimes = after.map(a => {
        const r = inclusiveDaysToDrawingRange(a.first_day, a.last_day);
        return { start: r.from?.getTime() ?? -Infinity, end: r.to?.getTime() ?? Infinity };
    });

    const removedBefore = before.filter(b => {
        const bRange = inclusiveDaysToDrawingRange(b.first_day, b.last_day);
        const bStart = bRange.from?.getTime() ?? -Infinity;
        const bEnd = bRange.to?.getTime() ?? Infinity;
        return !afterTimes.some(({ start, end }) => start < bEnd && end > bStart);
    });

    const removedSegments = clipPeriodsToWindow(removedBefore, scale, () => 'removed');

    // Merge all segments and sort by pixel x position.
    const merged = [...afterSegments, ...removedSegments];
    merged.sort((a, b) => a.x - b.x);

    return merged;
}

/**
 * Split result for the two-row diff layout.
 *
 * `beforeRow` — every `before` period rendered as-is in its normal neutral
 *   (`unchanged`) appearance: the current state, shown without diff emphasis.
 *   Removals are NOT colour-coded here — a removed/cleared period is conveyed
 *   purely by its absence in the after row, not by red de-emphasis in the
 *   before row.
 * `afterRow` — the `after` periods classified by changeKind (added /
 *   value-changed / unchanged / truncated). Cleared/removed periods simply do
 *   not appear here, reading as a gap.
 *
 * @public
 */
export interface DiffRows<V> {
    beforeRow: ClippedSegment<V>[];
    afterRow: ClippedSegment<V>[];
}

/**
 * Compute two separate segment rows for the diff two-row layout.
 *
 * Only valid when `after` is defined. Returns both rows so TimelineLane can
 * render them independently with aligned geometry on the same pixel scale.
 *
 * @param before - The before periods.
 * @param after  - The after periods.
 * @param scale  - Pixel scale for the visible window.
 */
export function computeDiffRows<V>(before: TimelinePeriod<V>[], after: TimelinePeriod<V>[], scale: TimelineScale): DiffRows<V> {
    // Before row: the current state, shown neutrally. Every before period is
    // `unchanged` — removals are conveyed by their absence in the after row, not
    // by red de-emphasis here.
    const beforeRow = clipPeriodsToWindow(before, scale, () => 'unchanged');

    // After row: after periods classified against before.
    const afterRow = clipPeriodsToWindow(after, scale, p => classifyChangeKind(p, before));

    return { beforeRow, afterRow };
}
