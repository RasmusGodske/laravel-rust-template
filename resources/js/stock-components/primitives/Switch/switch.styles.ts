/**
 * Switch styling contract — our own class strings, framework-neutral.
 *
 * The toggle is a native <button role="switch">. Axes: the boolean value (track
 * fill + thumb translate), `invalid` (error STATE), and `disabled`.
 */

/** Track base — size, shape, transitions, and disabled affordances. */
export const switchBase =
    'inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent shadow-sm transition-colors outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50';

/** Focus-visible ring. */
export const switchFocus = 'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]';

/** Invalid drives a destructive ring/border state, mirroring TextInput/Textarea. */
export const switchInvalid = 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/30 aria-invalid:border-destructive';

/** Track fill by checked state. */
export const switchTrackOn = 'bg-primary';
export const switchTrackOff = 'bg-input';

/** The sliding thumb. */
export const switchThumb = 'pointer-events-none block size-4 rounded-full bg-card shadow-sm transition-transform';

/** Thumb position by checked state. */
export const switchThumbOn = 'translate-x-4';
export const switchThumbOff = 'translate-x-0';
