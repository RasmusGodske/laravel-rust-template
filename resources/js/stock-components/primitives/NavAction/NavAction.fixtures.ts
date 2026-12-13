/**
 * NavAction's fixtures: its one state as plain data, which the page's artboards and the tests render. The icon is a
 * slot, not data, so the examples put a search icon in it.
 */
export interface NavActionStoryArgs {
    /** The action label (default slot). */
    label: string;
    /** Tooltip shown when the sidebar collapses to the icon rail. */
    tooltip?: string;
}

interface NavActionStory {
    name: string;
    args: NavActionStoryArgs;
}

export const navActionStories: NavActionStory[] = [{ name: 'Default', args: { label: 'Search customers', tooltip: 'Search customers' } }];
