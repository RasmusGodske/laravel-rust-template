/**
 * TablePanel's fixtures: which of its regions are filled (toolbar, selection row, footer) and the rows of a small
 * table for its body, as plain data, which the page's artboards and the tests render. The slots are not data, so
 * `countLabel`, `selectionLabel` and `summary` stand for the text each region shows.
 */
export interface TablePanelStoryArgs {
    /** Toolbar count text, e.g. "3 tasks". Omit to render no toolbar. */
    countLabel?: string;
    /** Selection-row text, e.g. "2 selected". Omit to render no selection row. */
    selectionLabel?: string;
    /** Footer range summary, e.g. "Showing 1–3 of 3". Omit to render no footer. */
    summary?: string;
}

interface TablePanelStory {
    name: string;
    args: TablePanelStoryArgs;
}

/**
 * TablePanel axes: the toolbar, selection, and footer regions (present /
 * absent). The body (a small static table) is always present — it's the
 * panel's only required region and what the full-bleed frame is proving.
 */
export const tablePanelStories: TablePanelStory[] = [
    {
        name: 'Full',
        args: { countLabel: '3 tasks', summary: 'Showing 1–3 of 3' },
    },
    {
        name: 'BodyOnly',
        args: {},
    },
    {
        name: 'Selection',
        args: { countLabel: '3 tasks', selectionLabel: '2 selected', summary: 'Showing 1–3 of 3' },
    },
];

/** The fixed demo rows both render fns paint into the body table. */
export const tablePanelDemoRows: ReadonlyArray<{ name: string; code: string }> = [
    { name: 'Write report', code: 'TSK-100' },
    { name: 'Review contract', code: 'TSK-200' },
    { name: 'Send invoice', code: 'TSK-300' },
];
