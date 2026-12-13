/**
 * Accordion's fixtures: its meaningful states as plain data, which the page's artboards and the tests render. Each
 * state describes the whole composed accordion: its sections (`items`), whether several may be open (`multiple`), and
 * which are open to begin with.
 */

export interface AccordionStoryItem {
    value: string;
    label: string;
    /** Panel body text rendered into AccordionContent. */
    content: string;
}

export interface AccordionStoryArgs {
    items: AccordionStoryItem[];
    /** When true, multiple items can be open at once. */
    multiple?: boolean;
    /** The default open value(s). String for single, string[] for multiple. */
    defaultValue?: string | string[];
}

interface AccordionStory {
    name: string;
    args: AccordionStoryArgs;
}

const baseItems: AccordionStoryItem[] = [
    {
        value: 'billing',
        label: 'Billing address',
        content: 'Enter your billing address to receive invoices at the correct location.',
    },
    {
        value: 'payment',
        label: 'Payment method',
        content: 'Choose how you want to pay — credit card, bank transfer, or invoice.',
    },
    {
        value: 'notifications',
        label: 'Notification preferences',
        content: 'Configure which events trigger email, SMS, or in-app notifications.',
    },
];

/**
 * Accordion axes: which item is open (affects the bordered-row expand state),
 * single vs multiple mode, and the default all-collapsed state.
 */
export const accordionStories: AccordionStory[] = [
    // First item open — default single mode.
    {
        name: 'Default',
        args: { items: baseItems, defaultValue: 'billing' },
    },
    // Second item open — single mode.
    {
        name: 'MiddleOpen',
        args: { items: baseItems, defaultValue: 'payment' },
    },
    // All collapsed — single mode, no default value.
    {
        name: 'AllCollapsed',
        args: { items: baseItems },
    },
    // Multiple mode — first two open simultaneously.
    {
        name: 'MultipleOpen',
        args: { items: baseItems, multiple: true, defaultValue: ['billing', 'payment'] },
    },
];
