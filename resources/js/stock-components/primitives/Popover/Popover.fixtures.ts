/**
 * Popover's fixtures: its placements as plain data, which the page's artboards and the tests render. Each is open, as a
 * closed popover is only its trigger; `trigger` is the trigger's label and `body` the text in the panel.
 */
type PopoverSide = 'top' | 'right' | 'bottom' | 'left';
type PopoverAlign = 'start' | 'center' | 'end';

export interface PopoverStoryArgs {
    /** Open, so the panel shows. */
    open: boolean;
    side: PopoverSide;
    align: PopoverAlign;
    /** Visible text label on the trigger button. */
    trigger: string;
    /** Body text rendered inside the content panel. */
    body: string;
    /** Optional width/layout override for the content panel. */
    contentClass?: string;
}

interface PopoverStory {
    name: string;
    args: PopoverStoryArgs;
}

/**
 * Popover axes: placement (`side` × `align`) is the one that shows for a panel placed against its trigger, so the
 * default bottom/start is here with two others. A fixed `contentClass` width keeps the panel the same size every time.
 */
export const popoverStories: PopoverStory[] = [
    {
        name: 'BottomStart',
        args: {
            open: true,
            side: 'bottom',
            align: 'start',
            trigger: 'Display options',
            body: 'Choose how the list is sorted and which columns it shows.',
            contentClass: 'w-64',
        },
    },
    {
        name: 'TopStart',
        args: {
            open: true,
            side: 'top',
            align: 'start',
            trigger: 'Display options',
            body: 'Choose how the list is sorted and which columns it shows.',
            contentClass: 'w-64',
        },
    },
    {
        name: 'RightCenter',
        args: {
            open: true,
            side: 'right',
            align: 'center',
            trigger: 'Display options',
            body: 'Choose how the list is sorted and which columns it shows.',
            contentClass: 'w-64',
        },
    },
];
