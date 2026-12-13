/**
 * ListRow styling contract — our own class strings, framework-neutral.
 *
 * One row of a list: a leading tile, a title with a line under it, a trailing value.
 * The row's surface is the whole target when it links or acts.
 */

/** The row's outer element (an li): rows touch, separated by a hairline. */
export const listRowRoot = 'list-none border-b-[0.5px] border-border last:border-b-0';

/** The row's surface: the full-width flex line, generous enough for a thumb. */
export const listRowSurface = 'flex w-full items-center gap-3 px-3.5 py-3 text-left';

/** Added when the surface links or acts: feedback on press and focus. */
export const listRowInteractive =
    'cursor-pointer transition-colors hover:bg-muted active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset';

/** The leading tile's box (an avatar, an icon in a circle). */
export const listRowLeading = 'flex shrink-0 items-center justify-center';

/** The text column: title above, subtitle below, each a block so that truncation applies (an inline span never clips). */
export const listRowText = 'min-w-0 flex-1';
export const listRowTitle = 'block truncate text-[13.5px] font-semibold text-foreground';
export const listRowSubtitle = 'truncate text-[11px] font-medium text-muted-foreground';

/** The trailing value, right-aligned and never squeezed. */
export const listRowTrailing = 'flex shrink-0 items-center gap-2 text-right text-sm font-bold text-foreground tabular-nums';

/** A control of the row's own (a checkbox, a menu), beside the surface so it is never inside the link. */
export const listRowActions = 'flex shrink-0 items-center pr-3.5';
