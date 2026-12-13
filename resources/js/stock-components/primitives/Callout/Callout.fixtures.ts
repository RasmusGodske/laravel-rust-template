/**
 * Callout's fixtures: its meaningful states as plain data, which the page's artboards and the tests render. `body` is
 * the callout's text (its default slot); `actionLabel`, when set, is the label of the one action in its action slot.
 */
import type { CalloutIntent } from './Callout.vue';

export interface CalloutStoryArgs {
    intent?: CalloutIntent;
    title?: string;
    icon?: boolean;
    body: string;
    /** When set, an inline link (label = this value) is rendered in #action. */
    actionLabel?: string;
}

interface CalloutStory {
    name: string;
    args: CalloutStoryArgs;
}

/** Intent axis first, then title, action, icon-less and long-text states. */
export const calloutStories: CalloutStory[] = [
    {
        name: 'Info',
        args: { intent: 'info', body: 'The column key is used in formulas and cannot be changed later.' },
    },
    {
        name: 'Neutral',
        args: { intent: 'neutral', body: 'This object has no custom columns yet.' },
    },
    {
        name: 'Success',
        args: { intent: 'success', body: '1,204 records imported. They are available in reports now.' },
    },
    {
        name: 'Warning',
        args: { intent: 'warning', body: 'Records that no longer match the filter stay synced until you remove them.' },
    },
    {
        name: 'Destructive',
        args: { intent: 'destructive', body: 'Deleting this column removes its values from every record.' },
    },
    {
        name: 'WithTitle',
        args: {
            intent: 'warning',
            title: 'Existing records are kept.',
            body: 'Narrowing the filter only affects records synced from now on.',
        },
    },
    {
        name: 'WithAction',
        args: { intent: 'success', body: 'Filter saved.', actionLabel: 'Undo' },
    },
    {
        name: 'NoIcon',
        args: { intent: 'info', icon: false, body: 'Values are rounded to two decimals when displayed.' },
    },
    {
        name: 'LongText',
        args: {
            intent: 'info',
            title: 'How this value is used.',
            body: 'The data key identifies this column in the integration payload, in exported files and in every formula that references it. Renaming the column label is safe; the key stays the same.',
            actionLabel: 'Read more',
        },
    },
    {
        name: 'Default',
        args: { body: 'The column key is used in formulas and cannot be changed later.' },
    },
];
