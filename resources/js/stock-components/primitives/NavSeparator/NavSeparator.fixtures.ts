/**
 * NavSeparator's fixtures: its one state, which the tests render. The divider takes no data, so the one entry carries
 * none; the page's artboard shows it between two rows of a sidebar.
 */
export interface NavSeparatorStoryArgs {
    /** Unused: the divider takes no data. */
    label?: string;
}

interface NavSeparatorStory {
    name: string;
    args: NavSeparatorStoryArgs;
}

export const navSeparatorStories: NavSeparatorStory[] = [{ name: 'Default', args: {} }];
