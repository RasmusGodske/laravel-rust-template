/**
 * Sparkline styling contract — our own class strings, framework-neutral.
 *
 * A small trend line with a soft area fill, drawn next to a figure that already
 * states the value. Semantic intent tokens only:
 *   intent: neutral | success | warning | destructive | info | brand
 */
export type SparklineIntent = 'neutral' | 'success' | 'warning' | 'destructive' | 'info' | 'brand';

export const sparklineBase = 'block w-full overflow-visible';

/** Keeps the line a constant thickness even though the svg stretches to its box. */
export const sparklineLine = 'fill-none stroke-[1.5] [vector-effect:non-scaling-stroke] [stroke-linecap:round] [stroke-linejoin:round]';

/** The soft fill under the line: the intent color at low opacity, no outline. */
export const sparklineArea = 'stroke-none';

/** Line color per intent. `neutral` uses `stroke-muted-foreground` (no solid neutral token). */
export const sparklineLineIntentClasses: Record<SparklineIntent, string> = {
    neutral: 'stroke-muted-foreground',
    success: 'stroke-success',
    warning: 'stroke-warning',
    destructive: 'stroke-destructive',
    info: 'stroke-info',
    brand: 'stroke-brand',
};

/** Area color per intent, matching the line at 15% opacity. */
export const sparklineAreaIntentClasses: Record<SparklineIntent, string> = {
    neutral: 'fill-muted-foreground/15',
    success: 'fill-success/15',
    warning: 'fill-warning/15',
    destructive: 'fill-destructive/15',
    info: 'fill-info/15',
    brand: 'fill-brand/15',
};
