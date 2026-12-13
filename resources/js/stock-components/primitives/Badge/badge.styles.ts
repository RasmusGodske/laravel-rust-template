/**
 * Badge styling contract — our own class strings, framework-neutral.
 *
 * Styling uses semantic intent tokens exclusively. Two axes:
 *   intent:  neutral | success | warning | destructive | info | brand
 *   variant: subtle (softer surface, default) | solid
 */
export type BadgeIntent = 'neutral' | 'success' | 'warning' | 'destructive' | 'info' | 'brand';
export type BadgeVariant = 'subtle' | 'solid';

export const badgeBase = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium';

export const badgeIntentClasses: Record<BadgeIntent, Record<BadgeVariant, string>> = {
    neutral: {
        subtle: 'bg-neutral-subtle text-neutral-subtle-foreground',
        solid: 'bg-neutral-subtle text-neutral-subtle-foreground', // neutral has no solid pair; falls back to subtle
    },
    success: {
        subtle: 'bg-success-subtle text-success-subtle-foreground',
        solid: 'bg-success text-success-foreground',
    },
    warning: {
        subtle: 'bg-warning-subtle text-warning-subtle-foreground',
        solid: 'bg-warning text-warning-foreground',
    },
    destructive: {
        subtle: 'bg-destructive-subtle text-destructive-subtle-foreground',
        solid: 'bg-destructive text-destructive-foreground',
    },
    info: {
        subtle: 'bg-info-subtle text-info-subtle-foreground',
        solid: 'bg-info text-info-foreground',
    },
    brand: {
        subtle: 'bg-brand-subtle text-brand-subtle-foreground',
        solid: 'bg-brand text-brand-foreground',
    },
};
