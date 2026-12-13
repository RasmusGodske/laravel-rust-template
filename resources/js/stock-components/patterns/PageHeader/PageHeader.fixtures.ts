/**
 * PageHeader's fixtures: its states (with an icon tile, a description and an action; plain with an action; title only)
 * as plain data, which the page's artboards and the tests render. The slots are described by data: `iconName` picks the
 * icon in the tile, `actionLabel` is the text of the one action button.
 */
export type PageHeaderIconName = 'library' | 'users' | 'none';

export interface PageHeaderStoryArgs {
    title: string;
    description?: string;
    /** Selects the icon-tile glyph; 'none' renders no icon tile (plain variant). */
    iconName?: PageHeaderIconName;
    /** When set, renders a single action button in the actions zone. */
    actionLabel?: string;
}

interface PageHeaderStory {
    name: string;
    args: PageHeaderStoryArgs;
}

/**
 * PageHeader axes: the icon tile (present / absent), the description, and the
 * right-aligned actions zone — shown fully-loaded, plain-with-actions, and
 * stripped to the bare required title.
 */
export const pageHeaderStories: PageHeaderStory[] = [
    {
        name: 'Full',
        args: {
            title: 'Price lists',
            description:
                'A price list sets what each product costs for a group of customers. Create one for each market, so every order is priced from the right list.',
            iconName: 'library',
            actionLabel: 'New price list',
        },
    },
    {
        name: 'PlainWithActions',
        args: {
            title: 'Users',
            description: 'Manage the people who can sign in to this organization.',
            actionLabel: 'New user',
        },
    },
    {
        name: 'TitleOnly',
        args: { title: 'Settings' },
    },
];
