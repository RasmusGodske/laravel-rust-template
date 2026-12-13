/**
 * Pure tick-generation logic for TimelineAxis — no Vue, no DOM, fully unit-testable.
 *
 * Extracted so that Vitest can assert tick labels and positions with a known width
 * without needing ResizeObserver or real layout geometry (which happy-dom returns as 0).
 */

export type TickInterval = 'month' | 'quarter' | 'year';

export interface AxisTick {
    /** The tick's date (first day of the period). */
    date: Date;
    /** Human-readable label for the tick. */
    label: string;
    /** Pixel offset from the left of the axis container. */
    x: number;
}

/**
 * Auto-select a tick interval from the range duration.
 *
 * - ≤ 14 months → month ticks  (covers a single year plus a short overhang)
 * - 15–36 months → quarter ticks
 * - > 36 months  → year ticks
 *
 * The ≤14 boundary keeps a 1-year range on monthly ticks with a comfortable
 * buffer — a window from Jan to Feb next year (13 months) still reads better
 * as months than as 5 quarter labels.
 */
function autoTickInterval(start: Date, end: Date): TickInterval {
    const months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
    if (months <= 14) return 'month';
    if (months <= 36) return 'quarter';
    return 'year';
}

/**
 * Generate tick marks for a [start, end] range rendered at `width` pixels.
 *
 * Returns an empty array when `width === 0` (guards against NaN propagation).
 *
 * @param start       - The left edge of the visible window.
 * @param end         - The right edge of the visible window.
 * @param width       - The pixel width of the container (0 → returns []).
 * @param interval    - The tick granularity. Defaults to auto-selection.
 */
export function computeAxisTicks(start: Date, end: Date, width: number, interval?: TickInterval): AxisTick[] {
    // Width guard — prevents NaN propagation (first render, ResizeObserver not yet fired).
    if (width === 0) return [];

    const resolved = interval ?? autoTickInterval(start, end);
    const spanMs = end.getTime() - start.getTime();
    const startMs = start.getTime();

    // Convert a date to a pixel offset.
    const toX = (d: Date): number => ((d.getTime() - startMs) / spanMs) * width;

    const ticks: AxisTick[] = [];

    if (resolved === 'month') {
        const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
        // Advance to first whole month boundary at or after `start`.
        if (cursor < start) {
            cursor.setMonth(cursor.getMonth() + 1);
        }
        while (cursor <= end) {
            ticks.push({
                date: new Date(cursor),
                label: formatMonth(cursor),
                x: toX(cursor),
            });
            cursor.setMonth(cursor.getMonth() + 1);
        }
    } else if (resolved === 'quarter') {
        // Quarter starts: Jan, Apr, Jul, Oct
        const qMonths = [0, 3, 6, 9];
        const cursor = new Date(start.getFullYear(), qMonths.find(m => m >= start.getMonth()) ?? 0, 1);
        if (cursor < start) {
            // Advance by one quarter
            const idx = qMonths.indexOf(cursor.getMonth());
            const nextQ = qMonths[(idx + 1) % 4];
            if (nextQ === 0) {
                cursor.setFullYear(cursor.getFullYear() + 1);
            }
            cursor.setMonth(nextQ);
        }
        while (cursor <= end) {
            ticks.push({
                date: new Date(cursor),
                label: formatQuarter(cursor),
                x: toX(cursor),
            });
            // Advance by one quarter
            const currentMonth = cursor.getMonth();
            const idx = qMonths.indexOf(currentMonth);
            const nextMonth = qMonths[(idx + 1) % 4];
            if (nextMonth === 0) {
                cursor.setFullYear(cursor.getFullYear() + 1);
            }
            cursor.setMonth(nextMonth);
        }
    } else {
        // Year ticks
        const cursor = new Date(start.getFullYear(), 0, 1);
        if (cursor < start) {
            cursor.setFullYear(cursor.getFullYear() + 1);
        }
        while (cursor <= end) {
            ticks.push({
                date: new Date(cursor),
                label: String(cursor.getFullYear()),
                x: toX(cursor),
            });
            cursor.setFullYear(cursor.getFullYear() + 1);
        }
    }

    return ticks;
}

// ── Formatters ──────────────────────────────────────────────────────────────

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatMonth(d: Date): string {
    return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

function formatQuarter(d: Date): string {
    const q = Math.floor(d.getMonth() / 3) + 1;
    return `Q${q} ${d.getFullYear()}`;
}
