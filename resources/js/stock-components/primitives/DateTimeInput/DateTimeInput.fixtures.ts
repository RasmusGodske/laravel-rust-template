/**
 * DateTimeInput's fixtures: its meaningful states as plain data, which the page's artboards and the tests render. A
 * state with a value has a fixed moment, so the calendar opens on the same month whenever it is shown.
 */
export interface DateTimeInputStoryArgs {
    modelValue?: string | null;
    ariaLabel?: string;
    placeholder?: string;
    disabled?: boolean;
    invalid?: boolean;
    fullWidth?: boolean;
    /** Whether the panel (calendar and time field) is shown open. */
    open?: boolean;
}

interface DateTimeInputStory {
    name: string;
    args: DateTimeInputStoryArgs;
}

export const dateTimeInputStories: DateTimeInputStory[] = [
    { name: 'Empty', args: { ariaLabel: 'Updated' } },
    { name: 'WithValue', args: { modelValue: '2026-03-01T14:30', ariaLabel: 'Updated' } },
    { name: 'FullWidth', args: { modelValue: '2026-03-01T09:00', ariaLabel: 'Updated', fullWidth: true } },
    { name: 'Disabled', args: { modelValue: '2026-03-01T14:30', ariaLabel: 'Updated', disabled: true } },
    { name: 'Open', args: { modelValue: '2026-03-01T14:30', ariaLabel: 'Updated', open: true } },
];
