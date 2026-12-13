/**
 * ConfirmDialog's fixtures: the questions it asks, as plain data, which the page's artboards and the tests render. Each
 * is open (`open: true`), since a closed dialog shows nothing, and `trigger` is the label of the button that asked.
 */
export interface ConfirmDialogStoryArgs {
    /** Open, so the dialog shows. */
    open: boolean;
    /** Title text in the dialog header. */
    title: string;
    /** Description text (description body mode). */
    description: string;
    /** Confirm button label. */
    confirmLabel: string;
    /** Cancel button label. */
    cancelLabel: string;
    /** When true the confirm button is the destructive (red) variant. */
    destructive: boolean;
    /** A close X in the corner (the confirms that always had one). */
    closable?: boolean;
    /** The label of the button that asked. */
    trigger: string;
}

interface ConfirmDialogStory {
    name: string;
    args: ConfirmDialogStoryArgs;
}

/** The plain and the destructive Confirm, and the one with a close X. */
export const confirmDialogStories: ConfirmDialogStory[] = [
    {
        name: 'Default',
        args: {
            open: true,
            title: 'Save changes?',
            description: 'Your changes will be applied immediately.',
            confirmLabel: 'Confirm',
            cancelLabel: 'Cancel',
            destructive: false,
            trigger: 'Open dialog',
        },
    },
    {
        name: 'Destructive',
        args: {
            open: true,
            title: 'Delete this item?',
            description: 'This action cannot be undone.',
            confirmLabel: 'Delete',
            cancelLabel: 'Cancel',
            destructive: true,
            trigger: 'Open dialog',
        },
    },
    {
        name: 'Closable',
        args: {
            open: true,
            title: 'Clear all columns?',
            description: 'You can add them back manually afterwards.',
            confirmLabel: 'Clear all',
            cancelLabel: 'Cancel',
            destructive: true,
            closable: true,
            trigger: 'Open dialog',
        },
    },
];
