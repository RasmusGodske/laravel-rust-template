/**
 * Shared filter-popover styling — used by MultiSelectFilter and SelectFilter.
 * our own class strings, framework-neutral, semantic tokens only.
 */

/** Popover body wrapper. */
export const filterPopoverBody = 'flex flex-col';

/** Search-box row at the top of the body. */
export const filterSearchWrap = 'p-2 border-b border-border';

/** Remote "showing X of Y" hint row. */
export const filterHintRow = 'px-3.5 py-1.5 text-xs text-muted-foreground border-b border-border';

/** Scrollable option list. */
export const filterList = 'max-h-72 overflow-auto p-1.5';

/** Uppercase group header. */
export const filterGroupHeader = 'px-2 pt-2 pb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground';

/** "Selected" section header (remote), tinted primary. */
export const filterSelectedHeader = 'px-2 pt-2 pb-1 text-xs font-bold uppercase tracking-wide text-primary';

/** One option row (a toggle button). */
export const filterRow =
    'flex items-center gap-2.5 w-full px-2 py-1.5 rounded-md cursor-pointer text-sm text-body-strong text-left hover:bg-muted transition-colors focus-visible:outline-none focus-visible:bg-muted';

/** The option's text label. */
export const filterRowLabel = 'whitespace-nowrap';

/** Right-aligned facet count. */
export const filterRowCount = 'ml-auto text-xs text-muted-foreground';

/** Loading state (remote). */
export const filterLoading = 'flex items-center justify-center gap-2 py-5 text-sm text-muted-foreground';

/** Empty state. */
export const filterEmpty = 'px-2 py-4 text-center text-sm text-muted-foreground';

/** Footer row. */
export const filterFooter = 'flex items-center justify-between px-3.5 py-2 border-t border-border';

/** Footer selection count. */
export const filterFooterCount = 'text-xs text-muted-foreground';

/** Footer clear link. */
export const filterFooterClear = 'text-sm font-semibold text-primary hover:underline';
