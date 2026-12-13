/**
 * Panel styling contract — our own class strings, framework-neutral.
 *
 */
export type PanelPadding = 'none' | 'default' | 'compact';

// `relative` is load-bearing: the actions cluster is positioned against it.
export const panelBase = 'relative bg-card rounded-lg shadow-sm border border-border';

export const panelPaddingClasses: Record<PanelPadding, string> = {
    none: 'p-0',
    default: 'p-4',
    compact: 'px-3.5 py-3',
};

// A `none`-padded body is edge-to-edge (a chart, a table, a row list), so it
// must clip to the panel's radius. Padded bodies never reach the corners.
export const panelClipClass = 'overflow-hidden';

// Actions cluster — pinned to the panel's top-right CORNER, deliberately not
// aligned to the title's line: one cluster for everything the caller puts
// there (edit control, menu, drag grip). 6px in from both edges.
export const panelActionsClass = 'absolute right-1.5 top-1.5 z-10 flex items-center gap-0.5';

// Title — a caption at the top of the body, in flow. NOT a header strip:
// no muted bar, no bottom border, no minimum height (that shape is Card's).
export const panelTitleClass = 'block truncate text-[11px] font-semibold uppercase tracking-[0.03em] text-body';
export const panelTitleSpacingClass = 'mb-1.5';

// Right-hand space the title reserves when `#actions` is present, so a long
// title truncates instead of running under the corner cluster. 2.5rem clears
// the ~2 icon buttons a panel corner is sized for; a wider cluster should use
// the `#title` slot and reserve its own space.
export const panelTitleReservedClass = 'pe-10';
