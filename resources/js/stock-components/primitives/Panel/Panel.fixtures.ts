/**
 * Panel's fixtures: the tiles it frames, as plain data, which the page's artboards and the tests render. A panel's
 * body is the caller's, so a tile is described by its caption (`title`) and the figure in its body (`value`).
 */
export type PanelPadding = 'none' | 'default' | 'compact';

export interface PanelStoryArgs {
    padding?: PanelPadding;
    /** The panel's caption. */
    title: string;
    /** The figure rendered in the body. */
    value: string;
}

interface PanelStory {
    name: string;
    args: PanelStoryArgs;
}

/** The axis Panel varies on: padding (default p-4 | compact px-3.5 py-3). */
export const panelStories: PanelStory[] = [
    {
        name: 'Default',
        args: { padding: 'default', title: 'Total sales', value: 'kr 1.250.000' },
    },
    {
        name: 'Compact',
        args: { padding: 'compact', title: 'Total sales', value: 'kr 1.250.000' },
    },
];

/** A dashboard's row of key figures, each with its trend (oldest first) for a tile that draws one. */
export const panelTiles: { title: string; value: string; trend: number[] }[] = [
    { title: 'Total sales', value: 'kr 1.250.000', trend: [12, 14, 13, 18, 22, 21, 27, 31, 36] },
    { title: 'Orders', value: '42', trend: [30, 28, 31, 25, 27, 33, 35, 38, 42] },
    { title: 'Conversion rate', value: '3,5 %', trend: [4.1, 3.9, 3.6, 3.8, 3.4, 3.5, 3.3, 3.6, 3.5] },
    { title: 'Average order', value: 'kr 29.760', trend: [22, 24, 23, 26, 25, 27, 28, 29, 30] },
];
