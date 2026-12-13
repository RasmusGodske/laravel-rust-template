/**
 * Checkbox styling contract — our own class strings, framework-neutral.
 *
 * The control is a native <input type="checkbox"> made style-able by
 * @tailwindcss/forms; `text-primary` sets the checked fill the plugin renders.
 */

/** Base — size, shape, checked fill, transitions, and disabled affordances. */
export const checkboxBase =
    'size-4 rounded-sm border-input text-primary shadow-sm transition-[color,box-shadow] duration-200 outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50';

/** Focus-visible ring. */
export const checkboxFocus = 'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]';

/** Invalid drives a destructive ring/border state, mirroring TextInput/Textarea. */
export const checkboxInvalid =
    'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/30 aria-invalid:border-destructive';
