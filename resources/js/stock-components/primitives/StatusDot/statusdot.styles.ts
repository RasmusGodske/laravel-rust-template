/**
 * StatusDot styling contract — our own class strings, framework-neutral.
 *
 * A small solid-color dot for at-a-glance status (chart legends, list rows,
 * "active" indicators). Styling uses semantic intent tokens exclusively. Two
 * axes plus an optional pulse:
 *   intent: neutral | success | warning | destructive | info | brand
 *   size:   sm (size-2) | md (size-2.5)        // the dedicated status-dot scale
 */
export type StatusDotIntent = 'neutral' | 'success' | 'warning' | 'destructive' | 'info' | 'brand';
export type StatusDotSize = 'sm' | 'md';

export const statusDotBase = 'inline-block shrink-0 rounded-full';

/**
 * Solid dot color per intent. `neutral` has no solid intent token, so it uses
 * `bg-muted-foreground` (slate-400) — a visible neutral that matches the
 * muted-chrome scale rather than the pale `neutral-subtle` pill surface.
 */
export const statusDotIntentClasses: Record<StatusDotIntent, string> = {
    neutral: 'bg-muted-foreground',
    success: 'bg-success',
    warning: 'bg-warning',
    destructive: 'bg-destructive',
    info: 'bg-info',
    brand: 'bg-brand',
};

export const statusDotSizeClasses: Record<StatusDotSize, string> = {
    sm: 'size-2',
    md: 'size-2.5',
};

/** Applied when `pulse` is set — the "active / in-progress" blink. */
export const statusDotPulse = 'animate-pulse';
