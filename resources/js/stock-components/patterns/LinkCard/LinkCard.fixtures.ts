/**
 * LinkCard's fixtures: its states (title only, with a description, with a count) as plain data, which the page's
 * artboards and the tests render. The icon is a component, so `iconName` names the Lucide icon the renderer maps it to.
 */
export type LinkCardIconName = 'settings' | 'users' | 'trophy';

export interface LinkCardStoryArgs {
    href: string;
    iconName: LinkCardIconName;
    title: string;
    description?: string;
    count?: number;
}

interface LinkCardStory {
    name: string;
    args: LinkCardStoryArgs;
}

/**
 * LinkCard axes: the hero icon, the required title, the optional
 * description and the optional count — shown title-only, with a description,
 * and with a count.
 */
export const linkCardStories: LinkCardStory[] = [
    { name: 'TitleOnly', args: { href: '/app/settings', iconName: 'settings', title: 'Settings' } },
    {
        name: 'WithDescription',
        args: {
            href: '/app/customer_status',
            iconName: 'trophy',
            title: 'Status',
            description: 'View customer status, invoices and system statistics',
        },
    },
    {
        name: 'Grid',
        args: {
            href: '/app/users',
            iconName: 'users',
            title: 'Users',
            description: 'Manage user accounts and permissions',
        },
    },
    {
        name: 'WithCount',
        args: {
            href: '/app/settings/access-requests',
            iconName: 'users',
            title: 'Access requests',
            description: 'Approve or decline people who asked to join.',
            count: 3,
        },
    },
];
