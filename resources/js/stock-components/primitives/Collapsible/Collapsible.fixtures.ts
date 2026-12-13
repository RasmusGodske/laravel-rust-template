/**
 * Collapsible's fixtures: its closed and open states as plain data, which the page's artboards and the tests render.
 * `title` is the trigger's label, `content` the text in the section, `defaultOpen` whether it starts open.
 */

export interface CollapsibleStoryArgs {
    title: string;
    /** Body content rendered into the default slot. */
    content: string;
    /** Whether the section starts open. */
    defaultOpen?: boolean;
}

interface CollapsibleStory {
    name: string;
    args: CollapsibleStoryArgs;
}

/**
 * Collapsible axes: closed (default) and open states.
 */
export const collapsibleStories: CollapsibleStory[] = [
    // Default closed state.
    {
        name: 'Default',
        args: {
            title: 'Notification preferences',
            content: 'Configure which events trigger email, SMS, or in-app notifications.',
        },
    },
    // Open state — expanded panel visible.
    {
        name: 'Open',
        args: {
            title: 'Notification preferences',
            content: 'Configure which events trigger email, SMS, or in-app notifications.',
            defaultOpen: true,
        },
    },
];
