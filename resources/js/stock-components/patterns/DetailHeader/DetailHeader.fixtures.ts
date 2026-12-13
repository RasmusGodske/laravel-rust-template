/**
 * DetailHeader's fixtures: the headers it draws, as plain data, which the page's artboards and the tests render. Its
 * slots are not data, so `iconName` names the lucide icon for the tile and `actionLabel` the one action beside it.
 */
export type DetailHeaderIconName = 'database' | 'fileText' | 'none';

export interface DetailHeaderStoryArgs {
    eyebrow?: string;
    title: string;
    badge?: string | number | null;
    badgeLabel?: string;
    headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
    /** Selects the icon-tile glyph; 'none' renders no icon tile. */
    iconName?: DetailHeaderIconName;
    /** When set, renders a single action button in the actions zone. */
    actionLabel?: string;
}

interface DetailHeaderStory {
    name: string;
    args: DetailHeaderStoryArgs;
}

/**
 * DetailHeader axes: the icon tile, the eyebrow label, the inline badge chip,
 * and the right-aligned actions zone — shown both fully-loaded and stripped to
 * the bare required title.
 */
export const detailHeaderStories: DetailHeaderStory[] = [
    {
        name: 'Full',
        args: {
            eyebrow: 'ACCOUNT · Customers',
            title: 'Acme Corp — Q3 Renewal',
            badge: 'Active',
            iconName: 'database',
            actionLabel: 'Edit',
        },
    },
    {
        name: 'TitleOnly',
        args: { title: 'Untitled record' },
    },
    {
        name: 'WithIconAndBadge',
        args: { title: 'Invoice #1042', badge: 12, iconName: 'fileText' },
    },
];
