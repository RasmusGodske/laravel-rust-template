/**
 * EmptyState's fixtures: its states (title only, with a sentence on why, with an action) as plain data, which the
 * page's artboards and the tests render. The icon is a component, so `iconName` names it; `actionLabel` is the text of
 * the one action under the sentence.
 */
export type EmptyStateIconName = 'inbox' | 'search' | 'fileText';

export interface EmptyStateStoryArgs {
    iconName: EmptyStateIconName;
    title: string;
    description?: string;
    /** When set, renders a single action button below the description. */
    actionLabel?: string;
}

interface EmptyStateStory {
    name: string;
    args: EmptyStateStoryArgs;
}

/**
 * EmptyState axes: the hero icon, the required title, the optional description,
 * and the optional action slot — shown title-only, with description, and fully
 * loaded with an action button.
 */
export const emptyStateStories: EmptyStateStory[] = [
    { name: 'TitleOnly', args: { iconName: 'inbox', title: 'No invoices yet' } },
    {
        name: 'WithDescription',
        args: {
            iconName: 'search',
            title: 'No results',
            description: 'Try adjusting your filters or search terms.',
        },
    },
    {
        name: 'WithAction',
        args: {
            iconName: 'fileText',
            title: 'No invoices',
            description: 'Invoices you create will appear here.',
            actionLabel: 'New invoice',
        },
    },
];
