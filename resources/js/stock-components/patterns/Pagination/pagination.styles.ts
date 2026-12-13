/**
 * Pagination styling contract — our own class strings, framework-neutral.
 *
 * Styling uses semantic tokens exclusively. Never raw palette utilities.
 */

/** Root nav wrapper. */
export const paginationBase = 'flex flex-wrap items-center gap-1';

/** Shared base for all page controls (links + disabled + active). */
export const paginationItemBase = 'inline-flex items-center justify-center min-w-[2rem] h-8 px-2 text-sm rounded border select-none';

/** Clickable page link — not the active page. */
export const paginationLink =
    'border-border text-body hover:bg-muted hover:border-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors';

/** Active (current) page indicator. */
export const paginationActive = 'border-primary bg-primary text-primary-foreground font-semibold pointer-events-none';

/** Disabled control (null URL — prev on page 1, next on last page). */
export const paginationDisabled = 'border-border text-muted-foreground opacity-50 pointer-events-none cursor-default';

/** Ellipsis separator between page-number groups. */
export const paginationEllipsis = 'border-transparent text-muted-foreground pointer-events-none select-none';
