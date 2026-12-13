import type { TimelineScale } from './timeline';

/**
 * Create an immutable, pure time↔pixel scale for a fixed viewport.
 *
 * Maps dates to pixel offsets proportionally:
 *   x(date) = (date − start) / (end − start) × width
 * and its inverse:
 *   date(px) = start + (px / width) × (end − start)
 *
 * Out-of-range dates/pixels extrapolate linearly — callers (e.g. TimelineLane)
 * receive the raw value and clamp at render time as needed.
 *
 * Divide-by-zero guard: when start === end or width === 0, x() always returns 0
 * and date() always returns start. This is a deterministic, documented no-op
 * rather than a NaN/Infinity leak.
 *
 * @param start - The date at pixel 0.
 * @param end   - The date at pixel `width`.
 * @param width - The total pixel width of the viewport.
 */
export function createTimelineScale(start: Date, end: Date, width: number): TimelineScale {
    const spanMs = end.getTime() - start.getTime();
    const startMs = start.getTime();

    // Guard: degenerate inputs produce a no-op scale (x→0, date→start).
    const degenerate = spanMs === 0 || width === 0;

    return {
        start,
        end,
        width,

        x(date: Date): number {
            if (degenerate) return 0;
            return ((date.getTime() - startMs) / spanMs) * width;
        },

        date(px: number): Date {
            if (degenerate) return new Date(startMs);
            return new Date(startMs + (px / width) * spanMs);
        },
    };
}
