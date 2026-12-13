/**
 * DateInput's fixtures: its meaningful states as plain data, which the page's artboards and the tests render. Every
 * state has a fixed day, so the calendar opens on the same month whenever it is shown; `open` shows it open.
 */
export interface DateInputStoryArgs {
    /** Whether the calendar is shown open. */
    open: boolean;
    /** The chosen day (YYYY-MM-DD). */
    value: string;
    /** Placeholder shown when no value is selected. */
    placeholder: string;
    /** Adds the "Clear" footer action (shown while a value is set). */
    clearable?: boolean;
}

interface DateInputStory {
    name: string;
    args: DateInputStoryArgs;
}

/** The open calendar, with and without Clear, and the closed button showing the day. */
export const dateInputStories: DateInputStory[] = [
    {
        name: 'Open',
        args: {
            open: true,
            value: '2024-06-15',
            placeholder: 'Pick a date',
        },
    },
    {
        name: 'ClosedWithValue',
        args: {
            open: false,
            value: '2024-06-15',
            placeholder: 'Pick a date',
        },
    },
    {
        name: 'OpenClearable',
        args: {
            open: true,
            value: '2024-06-15',
            placeholder: 'Pick a date',
            clearable: true,
        },
    },
];
