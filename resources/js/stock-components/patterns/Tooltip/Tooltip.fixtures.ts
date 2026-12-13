/**
 * Tooltip's fixtures: its placements as plain data, which the page's artboards and the tests render. Each is open, so
 * the hint shows without a hover; `trigger` is the text of the button it describes.
 */
type TooltipSide = 'top' | 'right' | 'bottom' | 'left';

export interface TooltipStoryArgs {
    /** Open, so the hint shows without a hover. */
    open: boolean;
    /** Which side of the trigger the content appears on. */
    side: TooltipSide;
    /** The tooltip text shown in the content panel. */
    content: string;
    /** Visible text label on the trigger button. */
    trigger: string;
}

interface TooltipStory {
    name: string;
    args: TooltipStoryArgs;
}

/** The default side, top, and bottom and right. */
export const tooltipStories: TooltipStory[] = [
    {
        name: 'Top',
        args: {
            open: true,
            side: 'top',
            content: 'Tooltip content',
            trigger: 'Hover me',
        },
    },
    {
        name: 'Bottom',
        args: {
            open: true,
            side: 'bottom',
            content: 'Tooltip content',
            trigger: 'Hover me',
        },
    },
    {
        name: 'Right',
        args: {
            open: true,
            side: 'right',
            content: 'Tooltip content',
            trigger: 'Hover me',
        },
    },
];
