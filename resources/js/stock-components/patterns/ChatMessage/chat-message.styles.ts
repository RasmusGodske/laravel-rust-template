/**
 * ChatMessage / ReactionChip styling contract — our own class strings,
 * framework-neutral.
 *
 * ChatMessage itself is pure composition of already-styled primitives
 * (Message/Bubble/Marker/Avatar) — it owns no class strings of its own. The
 * two axes below belong to `ReactionChip`, the one genuinely
 * new visual surface this pattern introduces:
 *
 * Dark-mode variants are dropped (DESIGN.md: color_mode is light-only, dark
 * tokens unmaintained) — none of the resolved classes below carry any.
 */
import { cva } from 'class-variance-authority';

export const reactionChipVariants = cva(
    'inline-flex items-center gap-1 rounded-full border border-transparent bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_5%)] focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] focus-visible:outline-none',
    {
        variants: {
            reactedByMe: {
                true: 'bg-brand-subtle text-brand-subtle-foreground hover:bg-[color-mix(in_oklch,var(--brand-subtle),var(--foreground)_5%)]',
                false: '',
            },
        },
        defaultVariants: {
            reactedByMe: false,
        },
    },
);
/** The glyph slot inside a chip — sizes text- and visual-kind glyphs to the same ~1-line box. */
export const reactionChipGlyphBase = 'flex items-center justify-center leading-none';

/** `#actions` hover-reveal wrapper — see the header comment above for the mechanism. */
export const chatMessageActionsBase =
    'flex items-center opacity-0 transition-opacity group-hover/message:opacity-100 group-focus-within/message:opacity-100';
