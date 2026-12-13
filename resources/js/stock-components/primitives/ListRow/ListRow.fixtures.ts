/**
 * ListRow's fixtures: its rows as plain data, which the page's artboards and the tests render. `trailing` is the text of
 * the trailing value and `leadingInitials` the initials of a leading avatar, both slots of the row.
 */
export interface ListRowStoryArgs {
    title: string;
    subtitle?: string;
    href?: string;
    clickable?: boolean;
    /** The trailing text, in the #trailing slot. */
    trailing?: string;
    /** The initials of the leading avatar, in the #leading slot. */
    leadingInitials?: string;
}

interface ListRowStory {
    name: string;
    args: ListRowStoryArgs;
}

/**
 * The states a row varies on: static, a link with every region filled, a button, and a row
 * with nothing but a title.
 */
export const listRowStories: ListRowStory[] = [
    { name: 'Default', args: { title: 'Payroll transfer', subtitle: '14.10.2026', trailing: '−12.450,00 DKK' } },
    {
        name: 'Link',
        args: {
            title: 'Monthly summary',
            subtitle: 'Anna Larsen · 01.10.2026 – 31.10.2026',
            href: '/invoices/1',
            trailing: '1.200,00 DKK',
            leadingInitials: 'AL',
        },
    },
    { name: 'Button', args: { title: 'Switch team', subtitle: 'Acme Advertising', clickable: true } },
    { name: 'TitleOnly', args: { title: 'Sign out' } },
];
