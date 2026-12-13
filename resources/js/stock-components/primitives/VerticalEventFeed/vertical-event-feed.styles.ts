/**
 * VerticalEventFeed styling contract — our own class strings, framework-neutral.
 *
 * VerticalEventFeed renders a vertical rail: each item is a marker (icon-in-circle
 * or dot) connected to the next by a vertical connector, next to a title + muted
 * meta line. Marker color follows the item's `intent`, routed through the
 * semantic SUBTLE token pair — never raw palette.
 */
export type VerticalEventFeedIntent = 'neutral' | 'success' | 'warning' | 'destructive' | 'info' | 'brand';

/**
 * Fixed-width marker column — marker and connector both center within this via
 * `items-center`, so alignment holds regardless of which marker (icon-circle
 * vs dot) a given row renders. No hardcoded offset (the prototype's `ml-[13px]`
 * this replaces).
 */
export const verticalEventFeedMarkerColumnClasses = 'flex w-8 shrink-0 flex-col items-center';

/** Icon-in-circle marker — size-8 circle, tinted by the item's intent SUBTLE token pair. */
export const verticalEventFeedMarkerCircleClasses = 'flex size-8 items-center justify-center rounded-full';
export const verticalEventFeedMarkerIconClasses = 'size-4';

/** No-icon marker — a small dot. */
export const verticalEventFeedDotClasses = 'size-2.5 rounded-full';

/** intent → subtle token pair for the icon-in-circle marker (background + icon color). */
export const verticalEventFeedMarkerIntentClasses: Record<VerticalEventFeedIntent, string> = {
    neutral: 'bg-neutral-subtle text-neutral-subtle-foreground',
    success: 'bg-success-subtle text-success-subtle-foreground',
    warning: 'bg-warning-subtle text-warning-subtle-foreground',
    destructive: 'bg-destructive-subtle text-destructive-subtle-foreground',
    info: 'bg-info-subtle text-info-subtle-foreground',
    brand: 'bg-brand-subtle text-brand-subtle-foreground',
};

/**
 * intent → dot fill. Reuses the SUBTLE-foreground token alone (the same color
 * the icon-in-circle marker uses for its icon) — the plain subtle background
 * token is too pale to read as a small filled dot.
 */
export const verticalEventFeedDotIntentClasses: Record<VerticalEventFeedIntent, string> = {
    neutral: 'bg-neutral-subtle-foreground',
    success: 'bg-success-subtle-foreground',
    warning: 'bg-warning-subtle-foreground',
    destructive: 'bg-destructive-subtle-foreground',
    info: 'bg-info-subtle-foreground',
    brand: 'bg-brand-subtle-foreground',
};

/**
 * Connector between items — never rendered after the last item. `flex-1` fills
 * the marker column's stretched height (the column stretches to match the
 * content column's natural height via flex's default `align-items: stretch`),
 * so the connector's length is derived from actual row content, not a
 * hardcoded pixel length.
 */
export const verticalEventFeedConnectorClasses = 'mt-1 w-0.5 flex-1 bg-border';

interface VerticalEventFeedMetaSegment {
    text: string;
    strong: boolean;
}

/**
 * Normalizes a `meta` entry (plain string or `{ text, strong? }`) into a
 * uniform shape for rendering. Pure and deterministic.
 */
export function normalizeMetaSegments(meta: (string | { text: string; strong?: boolean })[] | undefined): VerticalEventFeedMetaSegment[] {
    if (!meta) return [];
    return meta.map(segment =>
        typeof segment === 'string' ? { text: segment, strong: false } : { text: segment.text, strong: segment.strong ?? false },
    );
}
