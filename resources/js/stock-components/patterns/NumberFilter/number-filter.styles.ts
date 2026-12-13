/**
 * Shared scalar-filter styling (NumberFilter, MoneyFilter, and the date
 * filters reuse these). our own class strings, semantic tokens only;
 *.
 */

/** Popover body wrapper (footer sits flush below the padded controls). */
export const scalarBody = 'flex flex-col';

/** The padded control stack (operator picker + value inputs). */
export const scalarControls = 'flex flex-col gap-2 p-3';

/** Operator-picker trigger button. */
export const scalarOpTrigger =
    'flex items-center justify-between gap-2 w-full h-9 px-2.5 rounded-md border border-input bg-card text-sm text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25';

/** Inline (contained, non-portalled) operator menu. */
export const scalarOpMenu = 'absolute left-0 right-0 top-[calc(100%+4px)] z-10 rounded-md border border-border bg-popover shadow-lg p-1';

/** Operator menu row (a full-width button). */
export const scalarOpItem =
    'block w-full text-left px-2.5 py-1.5 rounded text-sm text-body-strong cursor-pointer hover:bg-muted focus-visible:outline-none focus-visible:bg-muted';

/** Selected operator menu row. */
export const scalarOpItemActive = 'bg-muted text-primary font-medium';

/** Two-input "between" grid. */
export const scalarBetween = 'grid grid-cols-[1fr_auto_1fr] items-center gap-1.5';

/** Dash between the between inputs. */
export const scalarDash = 'text-muted-foreground text-center';

/** Footer row. */
export const scalarFooter = 'flex items-center justify-between px-3.5 py-2 border-t border-border';

/** Footer "applies as you type" note. */
export const scalarFooterNote = 'text-xs text-muted-foreground';

/** Footer clear link. */
export const scalarFooterClear = 'text-sm font-semibold text-primary hover:underline';

/** Small From/To field label above a between date input. */
export const scalarFieldLabel = 'text-xs font-bold uppercase tracking-wide text-muted-foreground';

/** Stacked From/To layout for date "between". */
export const scalarDateStack = 'flex flex-col gap-1.5';
