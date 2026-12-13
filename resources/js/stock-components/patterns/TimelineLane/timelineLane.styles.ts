/**
 * TimelineLane styling contract — our own class strings, framework-neutral.
 *
 * TimelineLane renders one entity-less lane of PeriodValues on a self-owned scale.
 * Segments are absolutely positioned inside a relative container that fills its
 * parent width. The lane also handles clipping and continues affordances.
 *
 * In diff mode (when `after` is provided), the lane renders TWO stacked sub-rows:
 * a "Before" sub-row (the current history) and an "After" sub-row (the proposed
 * result). Each sub-row has its own segment container.
 */

/**
 * Root container — full width, relative so segments can be positioned inside.
 * Single-row mode: h-10 (40px). Diff mode overrides height via timelineLaneRootDiff.
 */
export const timelineLaneRoot = 'relative w-full h-10 overflow-hidden';

/**
 * Root container in diff mode — taller to accommodate two sub-rows + labels.
 * Replaces timelineLaneRoot when `after` is provided.
 */
export const timelineLaneRootDiff = 'relative w-full overflow-hidden';

/** Wrapper for a single sub-row inside the diff two-row layout. */
export const timelineLaneSubRow = 'relative w-full h-8';

/**
 * Absolute wrapper for each PeriodValue segment. Position (left/width) is set
 * via inline style; this class provides the top/bottom fill + flex layout, plus
 * a small horizontal inset (`px-0.5` = 2px each side) so the inner rounded bar
 * sits within its time-accurate slot and adjacent bars show a visible gap — each
 * period reads as its own distinct bar instead of one continuous tiled strip.
 */
export const timelineLaneSegment = 'absolute inset-y-0 flex px-0.5';

/**
 * "Continues" affordance overlay — rendered on either edge of a clipped
 * segment to signal the period extends beyond the visible window.
 * Appears as a faded gradient that bleeds off the edge.
 */
export const timelineLaneContinuesStart = 'absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-background/60 to-transparent pointer-events-none';

export const timelineLaneContinuesEnd = 'absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-background/60 to-transparent pointer-events-none';
