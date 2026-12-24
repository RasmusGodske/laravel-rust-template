import type { SettingsIndex } from '../../generated/pages';

export const settingsIndexFixture: SettingsIndex = {
    breadcrumbs: [{ label: 'Settings', href: null }],
    cards: [
        {
            key: 'users',
            title: 'Users',
            description: 'Who may sign in.',
            icon: 'Users',
            href: '/app/settings/users',
            count: null,
            order: 10,
        },
        {
            key: 'service-accounts',
            title: 'Service accounts',
            description: 'Machines that act on their own.',
            icon: 'Bot',
            href: '/app/settings/service-accounts',
            count: null,
            order: 20,
        },
        {
            key: 'other',
            title: 'Something else',
            description: 'A card whose icon the page does not know.',
            icon: 'Unknown',
            href: '/app/elsewhere',
            count: 3,
            order: 30,
        },
    ],
};

export const settingsIndexEmptyFixture: SettingsIndex = { ...settingsIndexFixture, cards: [] };
