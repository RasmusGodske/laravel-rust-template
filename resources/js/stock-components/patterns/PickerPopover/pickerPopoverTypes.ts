/**
 * What PickerPopover takes and hands back — framework-neutral, No Vue, no React.
 */

/**
 * The rows a picker shows, as the host's list query returns them. Structurally a subset of the
 * app's `ListQueryResult`, so a query composable plugs straight in.
 */
export type PickerPopoverResult<TRow> = {
    rows: TRow[];
    /** Rows matching the search, of which `rows` may be only the first part. */
    total: number;
    loading: boolean;
    error: string | null;
};

/** How a row should be drawn, handed to the `#option` slot to forward to `PickerOption`. */
export type PickerPopoverOption = {
    /** The text typed in the search field. */
    query: string;
    selected: boolean;
    /** The row the keyboard or pointer is on. */
    active: boolean;
};

/** Milliseconds after the last key before a search runs. Clearing the field runs at once. */
export const PICKER_SEARCH_DELAY_MS = 200;

/** Placeholder rows shown on the first load. */
export const PICKER_SKELETON_ROWS = 5;

/** The line under a list that shows only part of the matches. */
export function pickerTruncationNotice(shown: number, total: number): string | null {
    return total > shown ? `Showing the first ${shown} of ${total}. Search to narrow it down.` : null;
}
