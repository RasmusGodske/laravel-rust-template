/**
 * Bubble styling contract — our own class strings, framework-neutral.
 */
import type { VariantProps } from 'class-variance-authority';
import { cva } from 'class-variance-authority';

export type BubbleAlign = 'start' | 'end';

export const bubbleVariants = cva(
    'group/bubble relative flex w-fit min-w-0 flex-col gap-1 data-[align=end]:self-end max-w-[80%] data-[variant=ghost]:max-w-full group-data-[align=end]/message:self-end',
    {
        variants: {
            variant: {
                default:
                    '*:data-[slot=bubble-content]:bg-primary *:data-[slot=bubble-content]:text-primary-foreground [&>[data-slot=bubble-content]:is(button,a):hover]:bg-primary/80',
                secondary:
                    '*:data-[slot=bubble-content]:bg-neutral-subtle *:data-[slot=bubble-content]:text-foreground [&>[data-slot=bubble-content]:is(button,a):hover]:bg-[color-mix(in_oklch,var(--neutral-subtle),var(--foreground)_5%)]',
                muted: '*:data-[slot=bubble-content]:bg-neutral-subtle *:data-[slot=bubble-content]:text-muted-foreground [&>[data-slot=bubble-content]:is(button,a):hover]:bg-[color-mix(in_oklch,var(--neutral-subtle),var(--foreground)_5%)]',
                tinted: '*:data-[slot=bubble-content]:bg-brand-subtle *:data-[slot=bubble-content]:text-brand-subtle-foreground [&>[data-slot=bubble-content]:is(button,a):hover]:bg-[color-mix(in_oklch,var(--brand-subtle),var(--foreground)_5%)]',
                outline:
                    '*:data-[slot=bubble-content]:bg-card *:data-[slot=bubble-content]:border-border *:data-[slot=bubble-content]:text-body-strong [&>[data-slot=bubble-content]:is(button,a):hover]:bg-neutral-subtle',
                ghost: '*:data-[slot=bubble-content]:rounded-none *:data-[slot=bubble-content]:bg-transparent *:data-[slot=bubble-content]:p-0 *:data-[slot=bubble-content]:text-body [&>[data-slot=bubble-content]:is(button,a):hover]:bg-neutral-subtle',
                destructive:
                    '*:data-[slot=bubble-content]:bg-destructive-subtle *:data-[slot=bubble-content]:text-destructive-subtle-foreground [&>[data-slot=bubble-content]:is(button,a):hover]:bg-[color-mix(in_oklch,var(--destructive-subtle),var(--foreground)_5%)]',
            },
        },
        defaultVariants: {
            variant: 'secondary',
        },
    },
);
export type BubbleVariant = NonNullable<VariantProps<typeof bubbleVariants>['variant']>;

/**
 * BubbleContent's override, merged onto the vendored component's own base
 * classes. Replaces two vendor defaults that don't match our conventions:
 * `rounded-3xl` (DESIGN.md's radius catalog only allows rounded-lg/md/full —
 * rounded-3xl is explicitly forbidden) and a `ring-ring/30` focus ring
 * (DESIGN.md: "one focus ring everywhere" is `ring-ring/50`).
 */
export const bubbleContentBase =
    'rounded-lg [button,a]:focus-visible:border-ring [button,a]:focus-visible:ring-ring/50 [button,a]:focus-visible:ring-[3px] [button,a]:focus-visible:outline-none';

export type BubbleReactionsSide = 'top' | 'bottom';
export type BubbleReactionsAlign = 'start' | 'end';

/**
 * Structural positioning only — no color-token reskin needed here (`bg-muted`
 * and `ring-card` are already the semantic tokens, identical to upstream).
 * Owned here (not imported from ui/bubble) because this file must stay
 * framework-neutral.
 */
export const bubbleReactionsVariants = cva(
    'absolute z-10 flex w-fit items-center justify-center rounded-full ring-3 ring-card bg-muted shrink-0 gap-1 px-1.5 py-0.5 has-[button]:p-0 text-sm',
    {
        variants: {
            side: {
                top: 'top-0 -translate-y-3/4',
                bottom: 'bottom-0 translate-y-3/4',
            },
            align: {
                start: 'left-3',
                end: 'right-3',
            },
        },
        defaultVariants: {
            side: 'bottom',
            align: 'end',
        },
    },
);
