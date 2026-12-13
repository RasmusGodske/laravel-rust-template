/**
 * TimelineTable styling contract — our own class strings, framework-neutral.
 *
 * TimelineTable renders an entity column + one TimelineAxis + per-entity
 * TimelineLanes on a shared [start,end] window. Each entity's left cell and its
 * lane occupy ONE CSS-grid row (grid-template-columns: auto 1fr), so their
 * heights are coupled and alignment holds in before/after/both modes. A
 * selection-overlay layer spans the lane rows beneath the axis.
 */

/**
 * Root container — CSS grid with a fixed left column (entity names) and one
 * right-side column (lanes + axis). `relative` anchors the overlay layer.
 * Vertical breathing room lives INSIDE each row (per-cell `py-2` in the
 * template), not as a row-gap, so the space above the top lane and below the
 * bottom lane is symmetric and the border-b hairline ends up centered between
 * adjacent rows.
 */
export const timelineTableRoot = 'relative grid w-full' as const;

/** Header cell above the entity column (empty placeholder aligning with the axis). */
export const timelineTableEntityHeader = 'h-8' as const;

/**
 * The selection-overlay layer — spans all lane rows beneath the axis (grid
 * row `2 / span N`, column 2). It is the LAST grid item in those cells, so it
 * stacks ABOVE the lanes — it carries the committed selection overlays and the
 * drag ghost (which must sit on top). `relative` anchors those absolutely-
 * positioned children. `pointer-events-none` so empty timeline space falls
 * through to the lane grid items (drag-start is gated on the layer's bounding
 * rect); each interactive child re-enables pointer events. Gridlines do NOT live
 * here — they sit BEHIND the lanes in timelineTableGridlineLayer.
 */
export const timelineTableTrack = 'relative min-w-0 pointer-events-none' as const;

/**
 * The gridlines layer — same col-2 / rows-2..N+1 region as the overlay layer,
 * but rendered BEFORE the per-entity rows so it stacks at the BOTTOM, behind the
 * opaque lanes. This keeps vertical gridlines visible in empty lane areas and in
 * the gaps between period bars, while hidden behind each bar (no line cutting
 * through a value). `relative` anchors the absolutely-positioned gridline
 * children; `pointer-events-none` so it never intercepts lane interaction.
 */
export const timelineTableGridlineLayer = 'relative min-w-0 pointer-events-none' as const;

/**
 * Selection range overlay segment — absolutely positioned inside the overlay
 * layer. Left/width/top/bottom are set via inline style per selection range.
 * Interactive: a `<button>` wraps the overlay so it is keyboard-reachable.
 * `pointer-events-auto` re-enables clicks under the `pointer-events-none` layer.
 */
export const timelineTableSelectionOverlay = 'absolute pointer-events-auto bg-primary/20 border border-primary/40 rounded-sm' as const;

/**
 * Active (focused/selected) selection range overlay — stronger ring affordance
 * layered on top of the base overlay token.
 */
export const timelineTableSelectionOverlayActive = 'ring-2 ring-primary ring-offset-0' as const;

/** Drag ghost overlay while dragging — same visual as a committed range. */
export const timelineTableDragOverlay = 'absolute bg-primary/15 border border-primary/30 pointer-events-none rounded-sm' as const;

/** Axis row height. Must stay in sync with the axis component's root height. */
export const timelineTableAxisHeight = 'h-8' as const;

/** Divider between the entity column and the track. */
export const timelineTableDivider = 'border-r border-border' as const;

/**
 * One vertical gridline in the lanes area — absolutely positioned, spanning the
 * full height of the gridlines layer (below the axis). The gridlines layer is
 * rendered before the lanes in DOM order, so these sit behind the opaque period
 * bars without needing an explicit z-index.
 */
export const timelineTableGridline = 'absolute top-0 bottom-0 w-px bg-border pointer-events-none' as const;

/**
 * Date readout label pill shown at the edge of a drag/selection overlay.
 * Positioned absolutely inside the overlay; aria-hidden (decorative).
 */
export const timelineTableDateReadout =
    'absolute top-1 text-[10px] leading-none font-medium text-foreground/70 bg-background/80 rounded px-1 py-0.5 pointer-events-none select-none whitespace-nowrap' as const;

/**
 * Edge resize handle rendered at the left or right boundary of a committed
 * selection overlay. A thin vertical grip strip — visible affordance for
 * resizing that edge of the window. `cursor: ew-resize` is applied via the
 * utility class below.
 *
 * The handle is a `<button>` (or role="button") so it is keyboard-reachable.
 * It receives `data-edge-handle="start"` or `"end"` for test targeting.
 */
export const timelineTableEdgeHandle =
    'absolute top-0 bottom-0 w-2 flex items-center justify-center cursor-ew-resize z-10 group/handle select-none' as const;

/**
 * Visual grip indicator inside an edge handle — the three small vertical lines.
 * Hidden by default, shown on group hover/focus so the affordance doesn't
 * overwhelm the overlay at rest.
 */
export const timelineTableEdgeHandleGrip =
    'flex flex-col gap-px opacity-0 group-hover/handle:opacity-100 group-focus-visible/handle:opacity-100 transition-opacity' as const;

/** One dot / notch of the grip icon inside the edge handle. */
export const timelineTableEdgeHandleGripDot = 'w-0.5 h-3 rounded-full bg-primary/60' as const;

/**
 * The "today" marker — a hairline spanning every lane row, drawn in the overlay
 * layer above the bars. Decorative (aria-hidden) and non-interactive.
 */
export const timelineTableTodayMarker = 'absolute top-0 bottom-0 w-px bg-primary pointer-events-none' as const;
