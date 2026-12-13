/**
 * DataTable extracted class strings — framework-neutral. No Vue, no React, no runtime logic; just Tailwind strings.
 *
 * Sticky / z-index notes:
 *   - Sticky header cells: z-10 so they sit above the body cells while scrolling.
 *   - Sticky column cells: z-20 so they sit above body cells (and sticky header
 *     non-sticky columns) at all times.
 *   - The intersection of sticky header + sticky column: z-30 — the corner that
 *     must win over both.
 *   - All sticky cells carry `bg-background` (the semantic bg token, matching
 *     the table's own white surface — NOT `bg-background-app`, which is the
 *     app page-chrome tone and would seam against the table) so content
 *     scrolling beneath them is hidden.
 */

/** Scroll container wrapping the <table>. */
export const tableContainer = 'relative w-full overflow-x-auto';

/** The <table> element — `border-separate border-spacing-0` for sticky to work. */
export const tableBase = 'w-full caption-bottom text-sm border-separate border-spacing-0';

/** layout="fixed" adds table-fixed so `width` on columns is authoritative. */
export const tableFixed = 'table-fixed';

// ── Header ────────────────────────────────────────────────────────────────────

/**
 * <thead> — carries no border of its own. The header underline comes from
 * each <th>'s own conditional bottom border (thBase + cellBorderBottom when
 * `cellBordersHorizontal` is on) — the old `[&_tr]:border-b` here duplicated
 * that same line at the <tr> level, which is redundant now that the border
 * needs to be toggleable in one place.
 */
export const theadBase = '';

/** <th> shared base */
export const thBase = 'text-left align-middle font-medium text-xs text-muted-foreground whitespace-nowrap';

/** Sticky header (non-frozen column) — sits above body, below frozen header+column corners. */
export const thSticky = 'sticky top-0 z-10 bg-background';

/** Frozen header cell in a sticky-left or sticky-right column — top of the z stack. */
export const thStickyColumn = 'sticky top-0 z-30 bg-background';

// ── Body ──────────────────────────────────────────────────────────────────────

/** <tbody> */
export const tbodyBase = '[&_tr:last-child]:border-0';

/** <tr> body row — bottom border is separate (see `cellBorderBottom`), so `last:border-0` here still zeroes it via the `:last-child` selector's higher specificity regardless of which class carries the border. Hover highlight (develop) helps track a row across wide tables. */
export const trBase = 'transition-colors hover:bg-muted/50 last:border-0';

/** <tr> when the table has a @row-click handler — makes the row interactive. */
export const trClickable = 'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring';

/** <tr> when the row is selected */
export const trSelected = 'bg-muted/30';

/**
 * <tr> when the row is the page's active row (`activeRowKey`) — the one whose
 * detail is open beside the table. Brand tint plus a 3px brand bar on the
 * leading edge; `hover:` pins the same tint so hovering doesn't wash it out.
 * Listed after `trSelected` in the row's `cn()` so active wins over selected.
 *
 * The bar is an inset shadow on the row's FIRST cell, not on the <tr>: a
 * sticky leading cell (the select checkbox, a sticky-left column) has an
 * opaque background that paints over a row-level shadow, hiding the bar.
 */
export const trActive = 'bg-brand-subtle hover:bg-brand-subtle [&>td:first-child]:shadow-[inset_3px_0_0_var(--brand)]';

// ── Body cell ─────────────────────────────────────────────────────────────────

/** <td> shared base */
export const tdBase = 'align-middle';

/** density="comfortable" padding */
export const tdComfortable = 'px-4 py-2';

/** density="compact" padding */
export const tdCompact = 'px-3 py-1.5';

/** <td> in a sticky-left column */
export const tdStickyLeft = 'sticky left-0 z-20 bg-background';

/** <td> in a sticky-right column */
export const tdStickyRight = 'sticky right-0 z-20 bg-background';

/**
 * Background override for every sticky body cell (sticky data columns and the
 * select/expand control columns) on the active row. Sticky cells carry an
 * opaque `bg-background` to hide content scrolling beneath them; without this
 * they would show as white blocks inside the tinted active row.
 */
export const tdStickyActive = 'bg-brand-subtle';

// ── Control column cells (select / expand) ────────────────────────────────────

/** Shared padding for the control columns (select checkbox, expand chevron) — body cells. */
export const tdControl = 'sticky left-0 z-20 bg-background align-middle';

/**
 * Header cell for control columns (select-all / expand).
 * Must include `top-0` so these cells pin with the rest of the sticky header —
 * without it they scroll away on tall tables while the data column headers stay.
 */
export const thControl = 'sticky left-0 top-0 z-30 bg-background align-middle';

/**
 * Control column width (Tailwind class).
 * w-10 = 2.5rem = 40px. Keep this in sync with CONTROL_COL_WIDTH_PX below.
 */
export const controlColWidth = 'w-10';

/**
 * Pixel equivalent of `controlColWidth` (w-10 = 40px), used for computing
 * `left` offsets on sticky data-columns and the second control column.
 * Must stay in sync with `controlColWidth`.
 */
export const CONTROL_COL_WIDTH_PX = 40;

/**
 * Row/header bottom border (the `cellBordersHorizontal` prop, default true)
 * — the header underline and each body row's divider. Extracted out of
 * thBase/trBase into its own conditional class so a caller can turn row
 * dividers off (e.g. a vertical-only grid); on by default so every existing
 * DataTable consumer renders unchanged with zero prop changes (canonical-
 * component-api.md's migration-is-a-visual-no-op doctrine).
 */
export const cellBorderBottom = 'border-b border-border';

/**
 * Opt-in per-cell right border (the `cellBordersVertical` prop, default
 * false) — every header and body cell, including sticky/control columns,
 * gets a vertical separator. Off by default so existing DataTable consumers
 * render unchanged.
 */
export const cellBorderRight = 'border-r border-border';

// ── Alignment ─────────────────────────────────────────────────────────────────

export const alignLeft = 'text-left';
export const alignRight = 'text-right';
export const alignCenter = 'text-center';

// ── Sort button ───────────────────────────────────────────────────────────────

export const sortButton =
    'inline-flex items-center gap-1 font-medium text-xs text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring rounded';

export const sortButtonActive = 'text-foreground';

// ── Empty / Loading ───────────────────────────────────────────────────────────

export const emptyCell = 'py-12 text-center text-sm text-muted-foreground';

// ── Totals row (<tfoot>) ───────────────────────────────────────────────────────

/** <tfoot> — the totals row; medium weight to distinguish it from body rows. */
export const tfootBase = 'font-medium text-foreground';

/** Footer <td> — heavier top border separates totals from the body. */
export const tdFooter = 'border-t-2 border-border';

// ── Footer (pagination) ───────────────────────────────────────────────────────

/** Footer below the <table> for optional Pagination rendering. */
export const tableFooter = 'mt-4';
