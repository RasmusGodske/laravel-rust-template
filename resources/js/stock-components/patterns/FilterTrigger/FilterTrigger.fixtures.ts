/**
 * FilterTrigger's fixtures: the chip's states as plain data (empty, set, disabled, open), which the page's artboards and
 * the tests render.
 */
export interface FilterTriggerStoryArgs {
    label: string;
    summary?: string;
    placeholder?: string;
    active?: boolean;
    disabled?: boolean;
    /** Whether the panel is open. */
    open?: boolean;
}

interface FilterTriggerStory {
    name: string;
    args: FilterTriggerStoryArgs;
}

export const filterTriggerStories: FilterTriggerStory[] = [
    { name: 'Empty', args: { label: 'Status', placeholder: 'Any' } },
    { name: 'Active', args: { label: 'Status', summary: 'Active +1', active: true } },
    { name: 'ActiveAmount', args: { label: 'Amount', summary: '> 1,000 DKK', active: true } },
    { name: 'Disabled', args: { label: 'Status', placeholder: 'Any', disabled: true } },
    { name: 'Open', args: { label: 'Status', summary: 'Active +1', active: true, open: true } },
];
