/**
 * TablePanelSelectionBar's fixtures: its states (a count with or without a noun, one or several selected, with or
 * without an action) as plain data, which the page's artboards and the tests render. `actionLabel` is the text of the
 * one bulk action button put in its slot.
 */
export interface TablePanelSelectionBarStoryArgs {
    count: number;
    /** Singular noun for the count text ("user" renders "3 users selected"). */
    itemLabel?: string;
    /** Label of the one action button rendered in the default slot. */
    actionLabel?: string;
}

interface TablePanelSelectionBarStory {
    name: string;
    args: TablePanelSelectionBarStoryArgs;
}

export const tablePanelSelectionBarStories: TablePanelSelectionBarStory[] = [
    { name: 'Default', args: { count: 3, actionLabel: 'Bulk edit' } },
    { name: 'WithItemLabel', args: { count: 3, itemLabel: 'user', actionLabel: 'Delete' } },
    { name: 'SingleItem', args: { count: 1, itemLabel: 'user', actionLabel: 'Delete' } },
    { name: 'NoActions', args: { count: 2 } },
];
