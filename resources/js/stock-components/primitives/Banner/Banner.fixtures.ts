/**
 * Banner's fixtures: its meaningful states as plain data, which the page's artboards and the tests render. `message`
 * is the banner's text (its default slot); `actionLabel`, when set, is the label of the one action in its action slot.
 */
import type { BannerIntent } from './Banner.vue';

export interface BannerStoryArgs {
    intent?: BannerIntent;
    message: string;
    /** When set, an action button (label = this value) is rendered in #action. */
    actionLabel?: string;
}

interface BannerStory {
    name: string;
    args: BannerStoryArgs;
}

/** One state per intent with a plain message, then three intents with an action. */
export const bannerStories: BannerStory[] = [
    // Intent variants — no action slot.
    {
        name: 'Warning',
        args: { intent: 'warning', message: 'Your account is in onboarding mode.' },
    },
    {
        name: 'Neutral',
        args: { intent: 'neutral', message: 'Maintenance window scheduled tonight at 22:00.' },
    },
    {
        name: 'Success',
        args: { intent: 'success', message: 'All systems operational.' },
    },
    {
        name: 'Destructive',
        args: { intent: 'destructive', message: 'Service disruption detected. We are investigating.' },
    },
    {
        name: 'Info',
        args: { intent: 'info', message: 'A new version is available. Refresh to update.' },
    },
    {
        name: 'Brand',
        args: { intent: 'brand', message: 'Welcome to Acme — your workspace is ready.' },
    },

    // With action slot — covers the right-aligned CTA layout in each surface.
    {
        name: 'WarningWithAction',
        args: { intent: 'warning', message: 'You are viewing as another user.', actionLabel: 'Switch Back' },
    },
    {
        name: 'InfoWithAction',
        args: { intent: 'info', message: 'A new version is available.', actionLabel: 'Refresh' },
    },
    {
        name: 'DestructiveWithAction',
        args: { intent: 'destructive', message: 'Demo mode — changes will not be saved.', actionLabel: 'Exit Demo' },
    },

    // Default — no intent prop (resolves to warning).
    {
        name: 'Default',
        args: { message: 'Your account is in onboarding mode.' },
    },
];
