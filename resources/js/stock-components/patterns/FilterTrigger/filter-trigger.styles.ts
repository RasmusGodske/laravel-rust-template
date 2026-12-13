/**
 * FilterTrigger styling contract — our own class strings, framework-neutral.
 *
 * Semantic tokens only — never raw palette utilities.
 */

/** The chip button; every state shares this base. */
export const filterTriggerBase =
    'inline-flex items-center gap-1.5 h-8 pl-3 pr-2 rounded-lg border text-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none';

/** Empty (no selection) — resting + hover. */
export const filterTriggerInactive = 'bg-card border-input hover:bg-muted';

/** Has a selection — subtle primary tint. */
export const filterTriggerActive = 'bg-primary/5 border-primary/30 hover:bg-primary/10';

/** Additive while the popover is open — primary edge + focus ring. */
export const filterTriggerOpen = 'border-primary ring-2 ring-ring/25';

/** The label segment ("Status"). */
export const filterTriggerLabel = 'text-body';

/** The summary when empty ("Any"). */
export const filterTriggerPlaceholder = 'text-muted-foreground';

/** The summary when a selection is set ("Active +1"). */
export const filterTriggerSummary = 'text-primary font-semibold';

/** Trailing chevron. */
export const filterTriggerChevron = 'size-3.5 shrink-0 text-muted-foreground transition-transform';

/** Inline clear (×) affordance, shown only when active. */
export const filterTriggerClear =
    'inline-flex size-4 shrink-0 items-center justify-center rounded-full text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40';
