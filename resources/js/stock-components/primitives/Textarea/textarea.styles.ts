/**
 * Textarea styling contract — our own class strings, framework-neutral.
 *
 * TextInput's multi-line twin. Height auto-grows with content via
 * `field-sizing-content` from a `min-h-16` floor (no JS auto-grow needed).
 */

/** Base — structural, color, padding, transitions, and disabled affordances. */
export const textareaBase =
    'flex field-sizing-content min-h-16 w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-sm transition-[color,box-shadow] duration-200 outline-none placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50';

/** Focus-visible ring. */
export const textareaFocus = 'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]';

/** Invalid drives a destructive ring/border state, mirroring TextInput. */
export const textareaInvalid =
    'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/30 aria-invalid:border-destructive';
