/**
 * Marker styling contract — our own class strings, framework-neutral.
 *
 * `streaming` is the one ours only axis with no shadcn upstream equivalent:
 * a token-driven shimmer text treatment for in-progress AI states
 * ("Thinking…", "Searching…"). It targets the direct-child MarkerContent via
 * its `data-slot=marker-content` attribute (same child-selector technique as
 * Bubble's `*:data-[slot=bubble-content]:` variant classes), so Marker's
 * root carries the class but MarkerContent needs no prop of its own. The
 * `marker-shimmer` utility (defined in tokens.css, alongside
 * `skeleton-scan`) honors prefers-reduced-motion — a static muted-foreground
 * fallback, no gradient/animation. Dark-mode variants are dropped (DESIGN.md:
 * color_mode is light-only, dark tokens unmaintained).
 */
import type { VariantProps } from 'class-variance-authority';
import { cva } from 'class-variance-authority';

export const markerVariants = cva(
    "gap-2 text-xs text-muted-foreground [a]:hover:text-foreground [a]:underline-offset-3 [a]:underline [&_svg:not([class*='size-'])]:size-4 min-h-4 text-start group/marker relative flex w-full items-center",
    {
        variants: {
            variant: {
                default: '',
                border: 'border-b border-border pb-2',
                separator:
                    'before:h-px before:min-w-0 before:flex-1 before:bg-border after:h-px after:min-w-0 after:flex-1 after:bg-border before:me-1 after:ms-1',
            },
            streaming: {
                true: '*:data-[slot=marker-content]:marker-shimmer',
                false: '',
            },
        },
        defaultVariants: {
            variant: 'default',
            streaming: false,
        },
    },
);
export type MarkerVariant = NonNullable<VariantProps<typeof markerVariants>['variant']>;
