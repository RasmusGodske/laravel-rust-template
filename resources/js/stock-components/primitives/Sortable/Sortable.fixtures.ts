/**
 * Sortable's fixtures: a short list of items to reorder, as plain data, which the page's artboards and the tests render,
 * free to reorder and disabled. A Sortable draws no markup of its own, so whoever renders them draws the list and its rows.
 */
export interface SortableStoryArgs {
    items: { key: string; name: string }[];
    disabled?: boolean;
}

interface SortableStory {
    name: string;
    args: SortableStoryArgs;
}

const METRICS = [
    { key: 'total_expense', name: 'Total expense' },
    { key: 'total_value', name: 'Total value' },
    { key: 'percentage', name: 'Percentage' },
];

export const sortableStories: SortableStory[] = [
    { name: 'Default', args: { items: METRICS } },
    { name: 'Disabled', args: { items: METRICS, disabled: true } },
];
