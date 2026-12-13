/**
 * AppShell's fixtures: the frames it draws, as plain data, which the page's artboards and the tests render. The slots'
 * content (the nav rows with their icons, the logo, the footer) are components, so the data holds only the topbar's
 * props (title, breadcrumbs) and the nav as descriptors that an example maps to NavGroup and NavItem.
 */
interface AppShellNavRowArgs {
    label: string;
    href: string;
    active?: boolean;
}

export interface AppShellNavGroupArgs {
    label: string;
    rows: AppShellNavRowArgs[];
}

export interface AppShellStoryArgs {
    /** Page title — the trailing breadcrumb when no `breadcrumbs` is given. */
    title: string;
    /** The breadcrumb trail ({ name, link? }[]). */
    breadcrumbs?: { name: string; link?: string }[];
    /** The sidebar nav groups the story renders (mapped to NavGroup + NavItem). */
    nav: AppShellNavGroupArgs[];
}

interface AppShellStory {
    name: string;
    args: AppShellStoryArgs;
}

const NAV: AppShellNavGroupArgs[] = [
    { label: 'General', rows: [{ label: 'Dashboard', href: '/dashboard', active: true }] },
    {
        label: 'Billing',
        rows: [
            { label: 'Invoices', href: '/invoices' },
            { label: 'Payments', href: '/payments' },
        ],
    },
];

/**
 * The states AppShell varies on: the default frame (title-only breadcrumb), and a
 * frame with an explicit breadcrumb trail.
 */
export const appShellStories: AppShellStory[] = [
    { name: 'Default', args: { title: 'Dashboard', nav: NAV } },
    {
        name: 'WithBreadcrumbs',
        args: {
            title: 'Edit user',
            breadcrumbs: [{ name: 'Users', link: '/users' }, { name: 'Jane Doe', link: '/users/1' }, { name: 'Edit user' }],
            nav: NAV,
        },
    },
];
