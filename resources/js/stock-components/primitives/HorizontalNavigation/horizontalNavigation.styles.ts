/**
 * HorizontalNavigation styling contract — our own class strings,
 * framework-neutral (no Vue).
 *
 * Underline-tab treatment: a full-width bottom-border baseline; the active
 * option "covers" it with a brand-coloured underline (`-mb-px` overlaps the
 * baseline). Reads as one connected bar, not detached folder tabs.
 */
export const horizontalNavBase = 'flex w-full items-center gap-1 border-b border-border';

export const horizontalNavOptionBase =
    'relative -mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50';

export const horizontalNavOptionInactive = 'border-transparent text-muted-foreground hover:border-border hover:text-foreground';

export const horizontalNavOptionActive = 'border-primary text-foreground';
