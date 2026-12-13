/**
 * ProgressBar styling contract — our own class strings, framework-neutral.
 *
 * A plain determinate progress bar: a muted track with a colored fill. Distinct
 * from the animated App/ProgressBar — this is the design-system primitive.
 *   intent: neutral | success | warning | destructive | info | brand
 *   size:   sm (h-1.5) | md (h-2.5)
 */
export type ProgressBarIntent = 'neutral' | 'success' | 'warning' | 'destructive' | 'info' | 'brand';
export type ProgressBarSize = 'sm' | 'md';

export const progressBarTrack = 'w-full overflow-hidden rounded-full bg-muted';

export const progressBarSizeClasses: Record<ProgressBarSize, string> = {
    sm: 'h-1.5',
    md: 'h-2.5',
};

export const progressBarFillBase = 'h-full rounded-full transition-[width] duration-200';

/** Fill color per intent. `neutral` uses `bg-muted-foreground` (no solid neutral token). */
export const progressBarIntentClasses: Record<ProgressBarIntent, string> = {
    neutral: 'bg-muted-foreground',
    success: 'bg-success',
    warning: 'bg-warning',
    destructive: 'bg-destructive',
    info: 'bg-info',
    brand: 'bg-brand',
};
