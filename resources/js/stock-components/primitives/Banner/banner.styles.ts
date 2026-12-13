/**
 * Banner styling contract — our own class strings, framework-neutral.
 *
 * Styling uses solid intent tokens for the banner surface (a full-width strip
 * demands visual prominence). One axis:
 *   intent: neutral | success | warning | destructive | info | brand
 *
 * Neutral has no solid pair; it uses the subtle surface instead.
 */
export type BannerIntent = 'neutral' | 'success' | 'warning' | 'destructive' | 'info' | 'brand';

/** Base layout classes shared by every intent. */
export const bannerBase = 'relative w-full flex items-center justify-center py-2 px-4 text-sm font-medium';

/** Per-intent background + foreground token pairs. */
export const bannerIntentClasses: Record<BannerIntent, string> = {
    neutral: 'bg-neutral-subtle text-neutral-subtle-foreground',
    success: 'bg-success text-success-foreground',
    warning: 'bg-warning text-warning-foreground',
    destructive: 'bg-destructive text-destructive-foreground',
    info: 'bg-info text-info-foreground',
    brand: 'bg-brand text-brand-foreground',
};
