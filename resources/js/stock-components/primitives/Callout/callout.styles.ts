/**
 * Callout styling contract — our own class strings, framework-neutral.
 *
 * One neutral grey surface for every intent: the background never changes, only
 * the icon carries the intent colour (its solid intent token). A callout sits
 * inside content, so a coloured surface would out-shout the thing it explains.
 */
export type CalloutIntent = 'neutral' | 'info' | 'success' | 'warning' | 'destructive';

/** Which assistive-technology announcement the callout makes when it appears. */
export type CalloutLive = 'off' | 'polite' | 'assertive';

/** The surface every intent shares. */
export const calloutBase = 'flex items-start gap-2 rounded-lg bg-muted px-2.5 py-2 text-[13px] leading-normal text-body';

/** The 14px icon, nudged down so it centres on the first line of text. */
export const calloutIconBase = 'mt-0.5 size-3.5 shrink-0';

/** Per-intent icon colour — the only place the intent shows. */
export const calloutIconIntentClasses: Record<CalloutIntent, string> = {
    neutral: 'text-muted-foreground',
    info: 'text-info',
    success: 'text-success',
    warning: 'text-warning',
    destructive: 'text-destructive',
};

/** The text column: title, body and trailing action run as one paragraph. */
export const calloutText = 'min-w-0 flex-1';

/** The optional bold first sentence, in the same run as the body. */
export const calloutTitle = 'font-bold text-foreground';

/**
 * The trailing action (inline link or inline button). It follows the body after
 * a real space, not a margin, so it wraps and reads like the rest of the text.
 */
export const calloutAction = 'whitespace-nowrap';
