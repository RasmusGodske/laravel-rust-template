/**
 * EntityFrame's fixtures: the record pages it frames, as plain data, which the page's artboards and the tests render.
 *
 * The slots and callbacks are not data, so they are described by data: `avatarName` renders an Avatar, `notice` a
 * Callout, `menuItems` become descriptors that do nothing, `bodyBlocks` is that many placeholder cards in the body.
 * `width` is the width the frame is shown at, so its tab overflow is the same every time.
 */
import type { BadgeIntent } from '@/stock-components/primitives/Badge';
import type { CalloutIntent } from '@/stock-components/primitives/Callout';

interface StoryTab {
    value: string;
    label: string;
    href: string;
    count?: number | null;
}

export interface EntityFrameStoryArgs {
    title: string;
    tags?: { label: string; intent: BadgeIntent }[];
    meta?: { label: string; href?: string }[];
    description?: string | null;
    tabs: StoryTab[];
    activeTab: string;
    tabsLabel: string;
    primaryAction?: { label: string; href?: string };
    secondaryActions?: { label: string; href?: string }[];
    menuItems?: { label: string; destructive?: boolean }[];
    menuLabel?: string;
    /** Renders an Avatar (size lg) in the #avatar slot. */
    avatarName?: string;
    /** Renders one Callout in the #notice slot. */
    notice?: { intent: CalloutIntent; title: string; body: string; actionLabel: string };
    /** How many placeholder cards fill the body. */
    bodyBlocks?: number;
    /** Flush body: the blocks become a list pane with a sticky inspector beside it, both edge to edge. */
    flushInspector?: boolean;
    /** Width of the container the frame renders in, in px. */
    width: number;
    /** When set, the frame renders inside a scroll container of this height, scrolled by `scrolled` px. */
    scroll?: { height: number; scrolled: number };
    /** Injects an unlayered page-level `a { color: inherit }`, which must not recolour the button text. */
    hostileLinkStyle?: boolean;
}

interface EntityFrameStory {
    name: string;
    args: EntityFrameStoryArgs;
}

const userTabs: StoryTab[] = [
    { value: 'overview', label: 'Overview', href: '/users/42' },
    { value: 'documents', label: 'Documents', href: '/users/42/documents', count: 128 },
    { value: 'billing', label: 'Billing', href: '/users/42/billing' },
    { value: 'tasks', label: 'Tasks', href: '/users/42/tasks', count: 0 },
    { value: 'absence', label: 'Absence', href: '/users/42/absence' },
    { value: 'projects', label: 'Projects', href: '/users/42/projects', count: 3 },
    { value: 'teams', label: 'Teams', href: '/users/42/teams', count: 2 },
    { value: 'history', label: 'History', href: '/users/42/history' },
];

const userHeader = {
    title: 'Ada Lovelace',
    tabsLabel: 'User sections',
    menuLabel: 'User actions',
};

/**
 * Full header, minimal header, the overflow states, the sticky bar scrolled
 * under its header, and the link-style immunity check.
 */
export const entityFrameStories: EntityFrameStory[] = [
    {
        name: 'Full',
        args: {
            ...userHeader,
            avatarName: 'Ada Lovelace',
            tags: [
                { label: 'Active', intent: 'success' },
                { label: 'Invitation pending', intent: 'warning' },
            ],
            meta: [{ label: 'ada@example.com', href: 'mailto:ada@example.com' }, { label: 'Administrator' }, { label: 'Team Analytical' }],
            description: 'Leads the northern region and signs off the quarterly reports.',
            primaryAction: { label: 'Edit user', href: '/users/42/edit' },
            secondaryActions: [{ label: 'Resend invitation' }],
            menuItems: [{ label: 'Change currency…' }, { label: 'Disable user…', destructive: true }],
            notice: {
                intent: 'warning',
                title: 'The invitation has not been accepted.',
                body: 'Resend it if the e-mail address is right.',
                actionLabel: 'Resend invitation',
            },
            tabs: userTabs.slice(0, 4),
            activeTab: 'documents',
            bodyBlocks: 2,
            width: 960,
        },
    },
    {
        name: 'Minimal',
        args: {
            title: 'Custom field',
            tabsLabel: 'Custom field sections',
            tabs: [{ value: 'overview', label: 'Overview', href: '/fields/7' }],
            activeTab: 'overview',
            bodyBlocks: 1,
            width: 720,
        },
    },
    {
        name: 'ManyTabs',
        args: {
            ...userHeader,
            tags: [{ label: 'Active', intent: 'success' }],
            primaryAction: { label: 'Edit user', href: '/users/42/edit' },
            tabs: userTabs,
            activeTab: 'overview',
            bodyBlocks: 1,
            width: 720,
        },
    },
    {
        name: 'ActiveTabInMore',
        args: {
            ...userHeader,
            tags: [{ label: 'Active', intent: 'success' }],
            primaryAction: { label: 'Edit user', href: '/users/42/edit' },
            tabs: userTabs,
            activeTab: 'projects',
            bodyBlocks: 1,
            width: 720,
        },
    },
    {
        name: 'NarrowActionsWrap',
        args: {
            ...userHeader,
            avatarName: 'Ada Lovelace',
            tags: [{ label: 'Active', intent: 'success' }],
            meta: [{ label: 'ada@example.com' }, { label: 'Administrator' }],
            primaryAction: { label: 'Edit user', href: '/users/42/edit' },
            secondaryActions: [{ label: 'Resend invitation' }],
            menuItems: [{ label: 'Change currency…' }],
            tabs: userTabs.slice(0, 3),
            activeTab: 'overview',
            bodyBlocks: 1,
            width: 440,
        },
    },
    {
        name: 'StickyTabBar',
        args: {
            ...userHeader,
            tags: [{ label: 'Active', intent: 'success' }],
            description: 'Scrolled 200px: the header has gone, the tab bar stays at the top.',
            primaryAction: { label: 'Edit user', href: '/users/42/edit' },
            tabs: userTabs.slice(0, 4),
            activeTab: 'documents',
            bodyBlocks: 8,
            width: 720,
            scroll: { height: 360, scrolled: 200 },
        },
    },
    {
        name: 'FlushListWithInspector',
        args: {
            ...userHeader,
            tags: [{ label: 'Active', intent: 'success' }],
            primaryAction: { label: 'Edit user', href: '/users/42/edit' },
            tabs: userTabs.slice(0, 4),
            activeTab: 'documents',
            bodyBlocks: 12,
            flushInspector: true,
            width: 900,
            scroll: { height: 420, scrolled: 260 },
        },
    },
    {
        name: 'LinkStylesDoNotRecolourButtons',
        args: {
            ...userHeader,
            primaryAction: { label: 'Edit user', href: '/users/42/edit' },
            secondaryActions: [{ label: 'Bulk edit', href: '/users/42/bulk' }],
            tabs: userTabs.slice(0, 2),
            activeTab: 'overview',
            bodyBlocks: 1,
            width: 720,
            hostileLinkStyle: true,
        },
    },
];
