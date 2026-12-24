/**
 * AccountMenu's fixtures: its states as plain data, which the page's artboards and the tests render. The icons are named, not imported, so the data stays plain;
 * the harness picks the glyph.
 */
export type AccountMenuIconName = 'settings' | 'security' | 'administration' | 'sign-out';

export interface AccountMenuStoryArgs {
    name: string;
    detail: string;
    /** Whether the strip of icons is drawn: the avatar alone. */
    collapsed: boolean;
    /** Groups of entries: id, label, icon, and whether the choice ends something. */
    groups: { entries: { id: string; label: string; icon: AccountMenuIconName; destructive?: boolean }[] }[];
    /** A project's own line at the bottom of the menu (a version), when it has one. */
    footer?: string;
}

interface AccountMenuStory {
    name: string;
    args: AccountMenuStoryArgs;
}

const ordinary = [
    {
        entries: [
            { id: 'profile', label: 'Personal settings', icon: 'settings' as const },
            { id: 'security', label: 'Security', icon: 'security' as const },
        ],
    },
    { entries: [{ id: 'sign-out', label: 'Sign out', icon: 'sign-out' as const, destructive: true }] },
];

const admin = [
    {
        entries: [
            { id: 'profile', label: 'Personal settings', icon: 'settings' as const },
            { id: 'security', label: 'Security', icon: 'security' as const },
            { id: 'administration', label: 'Administration', icon: 'administration' as const },
        ],
    },
    ordinary[1]!,
];

export const accountMenuStories: AccountMenuStory[] = [
    { name: 'Ordinary', args: { name: 'Mette Holm', detail: 'mette@example.net', collapsed: false, groups: ordinary } },
    { name: 'Admin', args: { name: 'Mette Holm', detail: 'mette@example.net', collapsed: false, groups: admin } },
    { name: 'Strip', args: { name: 'Mette Holm', detail: 'mette@example.net', collapsed: true, groups: ordinary } },
    {
        name: 'WithAProjectsOwnLine',
        args: { name: 'Mette Holm', detail: 'mette@example.net', collapsed: false, groups: ordinary, footer: 'Version 1.4.2' },
    },
];
