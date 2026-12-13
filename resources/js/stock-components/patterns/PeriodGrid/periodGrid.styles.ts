/**
 * PeriodGrid styling contract — our own class strings, framework-neutral.
 *
 * PeriodGrid is a card: a toolbar (subject + Today) over one sideways-scrolling
 * table. The table's first column (row labels) is sticky, so labels stay put
 * while the time axis and the rows scroll beneath them. The 248px label column,
 * 52px axis row and 56px rows match `PERIOD_GRID_LABEL_WIDTH` and the cell
 * geometry in `periodGridLayout.ts`.
 */

/** The card. */
export const periodGridRoot = 'rounded-lg border border-border bg-card text-sm text-foreground';

/** Toolbar row above the grid. */
export const periodGridToolbar = 'flex items-stretch min-h-[57px] border-b border-border';

/** Toolbar's left cell, above the row labels — holds the `#subject` slot. */
export const periodGridSubject = 'flex flex-none items-center gap-2.5 w-[248px] min-w-0 py-2.5 pl-4 pr-3 border-r border-border';

/** Toolbar's right cell — Today button and the read-only badge. */
export const periodGridActions = 'flex flex-1 min-w-0 flex-wrap items-center gap-4 px-4 py-3';

/** The sideways-scrolling viewport around the table. */
export const periodGridViewport = 'relative overflow-x-auto overflow-y-hidden';

/** Everything that scrolls; its width is set inline (label column + every year). */
export const periodGridCanvas = 'relative';

/** The table — fixed layout, separate borders so the sticky column keeps its own. */
export const periodGridTable = 'table-fixed border-separate border-spacing-0';

/** Header cell above the row labels (sticky). */
export const periodGridCornerCell =
    'sticky left-0 z-20 h-[52px] bg-card border-r border-b border-border pl-4 pr-2 text-left align-middle font-medium text-foreground';

/** Header cell holding the time axis. */
export const periodGridAxisCell = 'h-[52px] p-0 border-b border-border text-left align-top font-normal';

/** A row's label cell (sticky). */
export const periodGridLabelCell =
    'sticky left-0 z-20 h-14 bg-card border-r border-b border-border pl-4 pr-3 text-left align-middle font-medium text-foreground';

/** Default row label text — one line, truncated. */
export const periodGridLabelText = 'block truncate';

/** A row's lane cell — positions its cells. */
export const periodGridLaneCell = 'relative h-14 p-0 border-b border-border';

/** The list of cells in a lane. */
export const periodGridLaneList = 'absolute inset-0';

/** Lines across the rows, behind the cells; top clears the axis row, left/width inline. */
export const periodGridLines = 'absolute top-[52px] bottom-0 pointer-events-none';

/** A line at a year boundary. */
export const periodGridLineYear = 'absolute inset-y-0 w-px bg-border-strong';

/** A line at a quarter boundary. */
export const periodGridLineQuarter = 'absolute inset-y-0 w-px bg-border';

/** A line between months. */
export const periodGridLineMonth = 'absolute inset-y-0 w-px bg-border/45';

/** Today's line across the rows — faint, above the cells, below the sticky labels. */
export const periodGridTodayLine = 'absolute top-[52px] bottom-0 w-0.5 -ml-px bg-primary/40 pointer-events-none';

/** One cell's slot in a lane; left/width inline. */
export const periodGridCellSlot = 'absolute top-2.5 h-[35px]';

/** A value bar's label — centred on its inline `left`. */
export const periodGridValueLabel = 'absolute top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap tabular-nums';

/** Arrow at a bar's open start. */
export const periodGridArrowStart = 'absolute left-1.5 top-1/2 -translate-y-1/2';

/** Arrow at a bar's open end. */
export const periodGridArrowEnd = 'absolute right-1.5 top-1/2 -translate-y-1/2';

/** Shared focus ring for the non-bar cells. */
const periodGridCellFocus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

/** A bucket holding several values — dashed outline. */
export const periodGridSeveralCell = `flex size-full items-center justify-center overflow-hidden whitespace-nowrap rounded-md border border-dashed border-border-strong bg-card px-0.5 text-xs font-medium text-body-strong tabular-nums ${periodGridCellFocus}`;

/** The several-values text — ellipsis when it still overflows. */
export const periodGridSeveralText = 'truncate';

/** A stretch with no value — dashed outline over a hatch. */
export const periodGridEmptyCell = `relative block size-full overflow-hidden whitespace-nowrap rounded-md border border-dashed border-border-strong bg-[repeating-linear-gradient(135deg,var(--color-border)_0_1px,var(--color-card)_1px_6px)] text-xs font-medium text-body ${periodGridCellFocus}`;

/** The "No value" label — a card-coloured pill over the hatch, centred on its inline `left`. */
export const periodGridEmptyText = 'absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded bg-card px-1.5';

/** The hover card — popover colours; the tooltip arrow (the only svg inside) is hidden. */
export const periodGridHoverCard =
    'flex max-w-[300px] flex-col gap-0.5 rounded-lg border border-border bg-popover px-2.5 py-2 text-xs leading-4 text-popover-foreground shadow-md [&_svg]:hidden';

/** The hover card's title. */
export const periodGridHoverTitle = 'text-sm font-semibold text-foreground tabular-nums';

/** A line under the hover card's title. */
export const periodGridHoverLine = 'text-body tabular-nums whitespace-nowrap';

/* ── Editing ─────────────────────────────────────────────────────────────── */

/** Pushes the changes bar (or the page's status) to the toolbar's right end. */
export const periodGridToolbarSpacer = 'flex-1';

/** The changes bar: stepping, Before/After, Copy link, Discard, Review & save. */
export const periodGridChangesBar = 'flex flex-wrap items-center gap-3';

/** Previous / count / next, kept together. */
export const periodGridStepper = 'flex items-center gap-0.5';

/** A label cell whose row has unsaved changes — a warning tint. */
export const periodGridLabelCellChanged = 'bg-[color-mix(in_oklch,var(--color-warning-subtle)_55%,var(--color-card))]';

/**
 * The label slot and the changes badge under it. Each child hugs its content
 * but is capped at the column's width, so a long label truncates instead of
 * spilling over the lane.
 */
export const periodGridLabelStack = 'flex min-w-0 flex-col items-start gap-0.5 *:max-w-full';

/**
 * The label slot with the changes badge beside it, on one line. The label
 * shrinks to what the badge leaves (so a long label truncates) and the badge
 * keeps its full width at the right end.
 */
export const periodGridLabelBeside = 'flex min-w-0 items-center gap-2.5 *:min-w-0';

/** The changes badge beside the label — pushed to the line's end, never squeezed. */
export const periodGridLabelBesideBadge = 'ml-auto shrink-0';

/** The lane, while it can be edited — the cells read as clickable; dragging selects buckets, not text. */
export const periodGridLaneEditable = 'cursor-pointer select-none';

/** Marks drawn over a lane: outlines, the selection, the stepped change. */
export const periodGridLaneMarks = 'pointer-events-none absolute inset-0';

/** A changed span — a dashed warning outline around it. */
export const periodGridChangeOutline = 'absolute top-[7px] h-[41px] rounded-lg border-2 border-dashed border-warning';

/** The buckets an open editor covers, or a drag in progress. */
export const periodGridSelection = 'absolute top-[5px] h-[45px] rounded-[7px] shadow-[inset_0_0_0_2px_var(--color-ring)]';

/** A handle at either end of the selection, dragged to move that end. */
export const periodGridHandle =
    'pointer-events-auto absolute top-[15px] h-[26px] w-2 cursor-ew-resize rounded bg-ring shadow-[0_0_0_2px_var(--color-card)] focus-visible:outline-none';

/** The start handle sits on the selection's left edge. */
export const periodGridHandleStart = '-ml-[3px]';

/** The end handle sits on the selection's right edge. */
export const periodGridHandleEnd = '-ml-[5px]';

/** The change the changes bar stepped to — a solid warning ring. */
export const periodGridStepRing =
    'absolute top-[3px] h-[49px] rounded-[9px] border-2 border-warning shadow-[0_0_0_4px_color-mix(in_oklch,var(--color-warning-subtle)_80%,transparent)]';

/** A changed month's dot under the axis; left inline. */
export const periodGridAxisMark = 'pointer-events-none absolute top-[43px] z-10 size-[5px] -ml-[2.5px] rounded-full bg-warning';

/** A hover-card line about the unsaved change ("Was 6.000"). */
export const periodGridHoverChange = 'text-warning-subtle-foreground tabular-nums whitespace-nowrap';

/** A hover-card hint ("Double-click to select the whole period"). */
export const periodGridHoverHint = 'text-muted-foreground whitespace-nowrap';

/** The card next to the change the changes bar stepped to. */
export const periodGridStepCard =
    'flex max-w-[320px] flex-col gap-0.5 rounded-lg border border-warning bg-popover px-2.5 py-2 text-xs leading-4 text-popover-foreground shadow-md [&_svg]:hidden';

/** "6.000 → 9.000" — the before struck through. */
export const periodGridBeforeAfter = 'flex items-center gap-1.5 tabular-nums whitespace-nowrap';

/** The value before a change. */
export const periodGridBefore = 'text-muted-foreground line-through';

/** The arrow between before and after. */
export const periodGridArrow = 'text-muted-foreground';

/** The value after a change. */
export const periodGridAfter = 'font-semibold text-foreground';

/** An editor popover: the value editor and the several-values editor. */
export const periodGridEditor = 'flex flex-col gap-2.5 p-3';

/** The value editor's width. */
export const periodGridEditorRange = 'w-[304px]';

/** The several-values editor's width. */
export const periodGridEditorParts = 'w-[340px] gap-3 p-4';

/** An editor's heading: the title, the "Was …" line and the close button. */
export const periodGridEditorHeader = 'flex items-start gap-2';

/** The title and the "Was …" line. */
export const periodGridEditorHeading = 'flex min-w-0 flex-1 flex-col';

/** An editor's title — the row label (and the bucket); wraps rather than cut. */
export const periodGridEditorTitle = 'break-words font-semibold text-foreground';

/** "Was 6.000 / 6.500" under an editor's title. */
export const periodGridEditorWas = 'text-xs text-warning-subtle-foreground';

/** Why the typed text isn't a value. */
export const periodGridEditorProblem = 'text-xs text-destructive';

/** From and Until side by side. */
export const periodGridEditorRangeFields = 'grid grid-cols-2 gap-2';

/** One of From / Until: its label over its select. */
export const periodGridEditorField = 'flex min-w-0 flex-col gap-1';

/** The From / Until label. */
export const periodGridEditorFieldLabel = 'text-xs text-body';

/** "Replaces 2 later values". */
export const periodGridEditorNote = 'text-xs text-body';

/** The editor's buttons. */
export const periodGridEditorActions = 'flex flex-wrap items-center gap-2';

/** The several-values editor's parts, one per line. */
export const periodGridEditorPartList = 'flex flex-col gap-2';

/** One part: its days, then its input. */
export const periodGridEditorPart = 'grid grid-cols-[minmax(0,1fr)_132px] items-center gap-2';

/** A part's days ("1–14 Apr"). */
export const periodGridEditorPartRange = 'text-[13px] text-body-strong';

/** A number input's text — right-aligned, tabular figures. */
export const periodGridNumberInput = 'text-right tabular-nums';

/** Pushes Apply to the right end of its line, after the "Whole month" buttons. */
export const periodGridEditorPush = 'ml-auto';

/* ── Change list ────────────────────────────────────────────────────────── */

/** The change list — one group per row. */
export const periodGridChangeList = 'flex flex-col gap-5';

/** One row's changes under its label. */
export const periodGridChangeGroup = 'flex flex-col gap-1.5';

/** A group's heading — the row label. */
export const periodGridChangeGroupTitle = 'font-semibold text-foreground';

/** The changes in a group. */
export const periodGridChangeItems = 'flex flex-col gap-1.5';

/** One change: its range, "before → after", and Remove. */
export const periodGridChangeItem =
    'grid grid-cols-[minmax(0,1fr)_auto_32px] items-center gap-3 rounded-lg border border-border py-1.5 pl-3 pr-1.5 text-[13px]';

/** A change with a problem — a destructive border. */
export const periodGridChangeItemProblem = 'border-destructive';

/** A change's range ("Jul 2026 – Sep 2026"). */
export const periodGridChangeRange = 'text-body-strong';

/** The problems under a change, across the whole line. */
export const periodGridChangeProblems = 'col-span-3 flex flex-col text-xs text-destructive';
