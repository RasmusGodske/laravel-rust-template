import { dayToUtcDate } from '@/stock-components/lib/timelineDays';

/**
 * Pure math helpers for TimelineTable.
 *
 * Extracted from the component so they can be unit-tested without a DOM or
 * happy-dom geometry (which returns zeros for everything).
 *
 * All functions are stateless and side-effect-free.
 */

/**
 * One 1D date-range selection segment, in half-open DRAWING coordinates
 * (`to` is exclusive — a bar stops AT `to`).
 *
 * This is an INTERNAL working type — drag/snap/overlap/edge-resize math stays
 * half-open and untouched by the public boundary change. The public model
 * type `v-model:selection` speaks is `SelectionRange` (inclusive
 * `first_day`/`last_day`), defined in `TimelineTable.vue`; the component
 * converts between the two at the model boundary via the shared
 * `lib/timelineDays.ts` helper.
 *
 * `id` is component-assigned (monotonic counter) and uniquely identifies this
 * range so it can be individually selected and deleted.
 */
export type DrawingRange = {
    id: string;
    from: Date;
    to: Date;
};

/** Date-only range used by pure math helpers that don't need an identity. */
type DateRange = Omit<DrawingRange, 'id'>;

/**
 * Convert drag pixel offsets (relative to the track element) to a date-only range.
 *
 * Returns {from, to} without an id — the component assigns an id when committing
 * the range to the selection model.
 *
 * @param startPx  - The pixel where the drag started (mousedown x offset from left of track).
 * @param endPx    - The pixel where the drag ended (mouseup x offset from left of track).
 * @param trackStartDate - The date at pixel 0.
 * @param trackEndDate   - The date at pixel `trackWidth`.
 * @param trackWidth     - The measured pixel width of the timeline track.
 * @returns A {from, to} range with from <= to (clamped to the track window).
 */
export function dragPixelsToRange(startPx: number, endPx: number, trackStartDate: Date, trackEndDate: Date, trackWidth: number): DateRange {
    const spanMs = trackEndDate.getTime() - trackStartDate.getTime();
    const startMs = trackStartDate.getTime();

    const pxA = Math.max(0, Math.min(trackWidth, startPx));
    const pxB = Math.max(0, Math.min(trackWidth, endPx));

    const dateA = new Date(startMs + (pxA / trackWidth) * spanMs);
    const dateB = new Date(startMs + (pxB / trackWidth) * spanMs);

    return dateA <= dateB ? { from: dateA, to: dateB } : { from: dateB, to: dateA };
}

/**
 * Return true when two selection ranges overlap (share any moment in time).
 * Touching ranges (A.to === B.from) are NOT considered overlapping.
 */
export function rangesOverlap(a: DateRange, b: DateRange): boolean {
    return a.from < b.to && a.to > b.from;
}

/**
 * Add a new range to the selection array, rejecting it if it overlaps any
 * existing range.  Returns the same reference if nothing changed.
 * The candidate must already carry an id (assigned by the caller).
 */
export function addNonOverlappingRange(selection: DrawingRange[], candidate: DrawingRange): DrawingRange[] {
    if (selection.some(r => rangesOverlap(candidate, r))) {
        return selection; // Reject — overlap detected.
    }
    return [...selection, candidate];
}

/**
 * Remove a range from the selection array by id.
 * Returns the same reference if no range with that id exists.
 *
 * Generic over any `{ id }` shape — id-filtering needs no date math, so this
 * works identically on the internal `DrawingRange[]` and the public
 * `SelectionRange[]` (consumers import this directly to prune their own
 * selection arrays).
 */
export function removeRangeById<T extends { id: string }>(selection: T[], id: string): T[] {
    const next = selection.filter(r => r.id !== id);
    return next.length === selection.length ? selection : next;
}

/**
 * Which edge of a selection range the user is dragging.
 * `"start"` → the `from` boundary; `"end"` → the `to` boundary.
 *
 * @public
 */
export type EdgeKind = 'start' | 'end';

/** One day in milliseconds — used as the minimum window width for edge-drag clamping. */
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Move one edge of an existing selection range to a new date, enforcing:
 *   1. `from < to` — minimum width of 1 day.
 *   2. Non-overlap — the dragged edge cannot cross a neighbouring range boundary.
 *   3. Stable id — the range identity is preserved.
 *
 * @param selection  - The full selection array (sorted by from date is assumed for neighbour lookup).
 * @param id         - The id of the range being resized.
 * @param edge       - Which edge to move: `"start"` (from) or `"end"` (to).
 * @param newDate    - The proposed new date for that edge (raw, before clamping).
 * @returns A new array with the updated range, or the **same reference** if nothing changed.
 */
export function moveRangeEdge(selection: DrawingRange[], id: string, edge: EdgeKind, newDate: Date): DrawingRange[] {
    const idx = selection.findIndex(r => r.id === id);
    if (idx === -1) return selection;

    const range = selection[idx];
    let proposed = newDate.getTime();

    if (edge === 'start') {
        // Clamp: must stay at least 1 day before `to`.
        const maxStartMs = range.to.getTime() - ONE_DAY_MS;
        proposed = Math.min(proposed, maxStartMs);

        // Non-overlap: must not intrude into the previous range.
        const prev = selection[idx - 1];
        if (prev) {
            proposed = Math.max(proposed, prev.to.getTime());
        }

        const newFrom = new Date(proposed);
        if (newFrom.getTime() === range.from.getTime()) return selection;
        const updated = [...selection];
        updated[idx] = { ...range, from: newFrom };
        return updated;
    } else {
        // Clamp: must stay at least 1 day after `from`.
        const minEndMs = range.from.getTime() + ONE_DAY_MS;
        proposed = Math.max(proposed, minEndMs);

        // Non-overlap: must not intrude into the next range.
        const next = selection[idx + 1];
        if (next) {
            proposed = Math.min(proposed, next.from.getTime());
        }

        const newTo = new Date(proposed);
        if (newTo.getTime() === range.to.getTime()) return selection;
        const updated = [...selection];
        updated[idx] = { ...range, to: newTo };
        return updated;
    }
}

// ── Snap-to-boundary ──────────────────────────────────────────────────────────

/**
 * Pixel distance within which a dragged edge snaps to a meaningful target.
 * Pixel-based (not date-based) so the feel is consistent regardless of zoom.
 *
 * @public
 */
export const SNAP_THRESHOLD_PX = 8;

/**
 * Snap a date to the nearest meaningful target when it is within `thresholdPx`
 * (measured in PIXELS via the scale, so the feel is zoom-independent).
 *
 * Returns the closest target whose pixel distance to `date` is `<= thresholdPx`;
 * if no target qualifies (or `targets` is empty) returns the ORIGINAL `date`
 * unchanged. Pure and deterministic — takes only the scale's `x` projection,
 * no DOM and no clock.
 *
 * @param date        - The raw (cursor) date to consider snapping.
 * @param targets     - Candidate snap dates (period boundaries, window edges, gridlines).
 * @param scale       - Provides `x(date)` → pixel position on the track.
 * @param thresholdPx - Max pixel distance to snap (default SNAP_THRESHOLD_PX).
 * @public
 */
export function snapDateToTargets(date: Date, targets: Date[], scale: { x: (d: Date) => number }, thresholdPx: number = SNAP_THRESHOLD_PX): Date {
    if (targets.length === 0) return date;

    const cursorPx = scale.x(date);
    let best: Date | null = null;
    let bestDistance = Infinity;

    for (const target of targets) {
        const distance = Math.abs(scale.x(target) - cursorPx);
        if (distance <= thresholdPx && distance < bestDistance) {
            best = target;
            bestDistance = distance;
        }
    }

    return best ?? date;
}

/**
 * Build a de-duplicated (by timestamp) union of snap-target date lists.
 *
 * Order of first appearance is preserved. Used by the component to merge period
 * boundaries, month gridlines, and committed window edges into one target set.
 *
 * @public
 */
export function collectSnapTargets(...lists: Date[][]): Date[] {
    const byTime = new Map<number, Date>();
    for (const list of lists) {
        for (const d of list) {
            const t = d.getTime();
            if (!byTime.has(t)) byTime.set(t, d);
        }
    }
    return [...byTime.values()];
}

// ── Date readout formatter ────────────────────────────────────────────────────

const DRAG_READOUT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Format a date as a compact short label for drag/selection readouts.
 *
 * Output: "1 Jul 2026" — day + short month + year.
 * Pure function, no locale dependency — safe in any environment.
 *
 * @public
 */
export function formatDragReadout(date: Date): string {
    const day = date.getDate();
    const month = DRAG_READOUT_MONTHS[date.getMonth()];
    const year = date.getFullYear();
    return `${day} ${month} ${year}`;
}

// ── Day marker ────────────────────────────────────────────────────────────────

const HALF_DAY_MS = 12 * 60 * 60 * 1000;

/**
 * Pixel x of the middle of an inclusive calendar day on a `[start, end]` window
 * drawn `width` px wide, so a marker sits inside the day's column. Null when the
 * track is unmeasured (`width <= 0`) or the day falls outside the window.
 */
export function dayMarkerX(day: string, start: Date, end: Date, width: number): number | null {
    if (width <= 0) return null;
    const noon = dayToUtcDate(day).getTime() + HALF_DAY_MS;
    if (noon < start.getTime() || noon > end.getTime()) return null;
    return ((noon - start.getTime()) / (end.getTime() - start.getTime())) * width;
}
