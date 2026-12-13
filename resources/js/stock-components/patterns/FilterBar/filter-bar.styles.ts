/**
 * FilterBar styling contract — our own class strings, framework-neutral.
 * Semantic tokens only.
 */

/** The wrapping chip row. */
export const filterBarRoot = 'flex flex-wrap items-center gap-2';

/** Leading funnel icon. */
export const filterBarIcon = 'size-4 shrink-0 text-muted-foreground';

/** The always-visible search input (when `searchable`). */
export const filterBarSearch = 'w-64 max-w-full';

/** "Clear all" button. */
export const filterBarClearAll =
    'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-sm font-semibold text-primary transition-colors whitespace-nowrap hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25';

/** Active-count badge in the "Clear all" button. */
export const filterBarBadge =
    'inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full bg-primary text-primary-foreground text-xs font-bold';
