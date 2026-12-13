/**
 * Select's fixtures: its meaningful states as plain data, which the page's artboards and the tests render. `value` is
 * the chosen option's value (the v-model); `open` shows the list, which a closed select does not.
 */
interface SelectOption {
    value: string | number;
    label: string;
    disabled?: boolean;
}

export interface SelectStoryArgs {
    /** When true the list of options is open. */
    open: boolean;
    /** The options rendered in the listbox. */
    options: SelectOption[];
    /** The selected value (shows the check indicator on its item). */
    value: string | number | null;
    /** Placeholder shown when no value is selected. */
    placeholder: string;
}

interface SelectStory {
    name: string;
    args: SelectStoryArgs;
}

const OPTIONS: SelectOption[] = [
    { value: 'draft', label: 'Draft' },
    { value: 'active', label: 'Active' },
    { value: 'archived', label: 'Archived' },
];

/**
 * Select's states: the open list and the closed control showing its chosen value.
 */
export const selectStories: SelectStory[] = [
    {
        // Open with nothing chosen yet: the whole list, under the control.
        name: 'Open',
        args: {
            open: true,
            options: OPTIONS,
            value: null,
            placeholder: 'Select…',
        },
    },
    {
        name: 'ClosedWithValue',
        args: {
            open: false,
            options: OPTIONS,
            value: 'active',
            placeholder: 'Select…',
        },
    },
];
