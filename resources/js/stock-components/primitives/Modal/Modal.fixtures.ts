/**
 * Modal's fixtures: its sizes and its side placement as plain data, open, with a title, a description, a line of body
 * text and the label of the one footer button, which the page's artboards and the tests render. `trigger` is the label
 * of the button that opens it.
 */
type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';

export interface ModalStoryArgs {
    /** Whether it is open. */
    open: boolean;
    /** Dialog width preset. */
    size: ModalSize;
    /** Where it sits: centred over the page (the default) or as a panel down the right edge. */
    placement?: 'center' | 'side';
    /** Title text rendered in the dialog header. */
    title: string;
    /** Description text rendered under the title. */
    description: string;
    /** Body text rendered in the default slot. */
    body: string;
    /** Footer button label rendered in the footer slot. */
    footer: string;
    /** The label of the button that opens it. */
    trigger: string;
}

interface ModalStory {
    name: string;
    args: ModalStoryArgs;
}

export const modalStories: ModalStory[] = [
    {
        name: 'Medium',
        args: {
            open: true,
            size: 'md',
            title: 'Confirm changes',
            description: 'Review the details before continuing.',
            body: 'This is the modal body content.',
            footer: 'Save',
            trigger: 'Open modal',
        },
    },
    {
        name: 'Small',
        args: {
            open: true,
            size: 'sm',
            title: 'Quick action',
            description: 'A compact dialog.',
            body: 'This is the modal body content.',
            footer: 'Confirm',
            trigger: 'Open modal',
        },
    },
    {
        name: 'Large',
        args: {
            open: true,
            size: 'lg',
            title: 'Detailed settings',
            description: 'A wider dialog for richer content.',
            body: 'This is the modal body content.',
            footer: 'Apply',
            trigger: 'Open modal',
        },
    },
    {
        name: 'Side',
        args: {
            open: true,
            size: 'md',
            placement: 'side',
            title: 'Edit metric',
            description: 'A panel beside the page.',
            body: 'This is the modal body content.',
            footer: 'Save',
            trigger: 'Open modal',
        },
    },
];
