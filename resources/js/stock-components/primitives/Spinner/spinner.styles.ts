/**
 * Spinner styling contract — our own class strings, framework-neutral.
 *
 * An animated loading indicator. Color is inherited via `currentColor` so the
 * spinner adapts to any text-color context (buttons, links, overlays). One axis:
 *   size: sm (size-4) | md (size-5, default) | lg (size-6)
 */
export type SpinnerSize = 'sm' | 'md' | 'lg';

export const spinnerBase = 'animate-spin';

export const spinnerSizeClasses: Record<SpinnerSize, string> = {
    sm: 'size-4',
    md: 'size-5',
    lg: 'size-6',
};
