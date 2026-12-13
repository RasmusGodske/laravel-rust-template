/**
 * Shared Tailwind class strings for the canonical input frame.
 *
 * Both TextInput and NumberInput import from here so that any change to the
 * input visual language updates both controls at once — zero drift.
 *
 * Consumers apply these constants directly in their `:class` binding alongside
 * their own size / padding logic.
 */

/** Base structural and color classes, applied to every input state. */
export const inputBase =
    'flex w-full min-w-0 rounded-md border border-input bg-card text-sm text-foreground shadow-sm transition-[color,box-shadow] duration-200 outline-none placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50';

/** Focus-ring classes — the single canonical focus ring. */
export const inputFocus = 'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]';

/** Additional classes applied when the field is in an invalid state. */
export const inputInvalid = 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/30 aria-invalid:border-destructive';
