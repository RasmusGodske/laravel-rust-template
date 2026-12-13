/**
 * Combobox's fixtures: its meaningful states as plain data, which the page's artboards and the tests render. `open`
 * says whether the list is shown open; `triggerRow` and `withPeople` describe what the slots draw.
 */
interface ComboboxOption {
    value: string | number;
    label: string;
    disabled?: boolean;
    group?: string;
    /** Whatever the `#option` and `#selected` slots draw (a person's initials and e-mail). */
    data?: { initials: string; email: string };
}

export interface ComboboxStoryArgs {
    /** Whether the list is shown open. */
    open: boolean;
    /** The options rendered in the list. */
    options: ComboboxOption[];
    /** The selected value shown on the trigger. */
    value: string | number | null;
    /** Placeholder shown when no value is selected. */
    placeholder: string;
    /** Shows the search input at the top of the list. */
    searchable?: boolean;
    /** With `searchable`, the list narrows by what is typed. */
    filterLocally?: boolean;
    /** A two-line row of the page's own that opens the list instead of the combobox's button (the `#trigger` slot). */
    triggerRow?: { title: string; hint: string };
    /** Draw each option and the selected value with the slots: initials, name and e-mail (the people picker). */
    withPeople?: boolean;
}

interface ComboboxStory {
    name: string;
    args: ComboboxStoryArgs;
}

const OPTIONS: ComboboxOption[] = [
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' },
    { value: 'cherry', label: 'Cherry' },
];

/** Options under two headings, plus one without a heading (listed above the headed groups). */
const GROUPED_OPTIONS: ComboboxOption[] = [
    { value: 'any', label: 'Any field' },
    { value: 'name', label: 'Name', group: 'Fields' },
    { value: 'amount', label: 'Amount', group: 'Fields' },
    { value: 'created_at', label: 'Created at', group: 'System' },
    { value: 'updated_at', label: 'Updated at', group: 'System' },
];

/** People, each with what the slots draw: initials in a round badge, the name, and the e-mail under it in the list. */
const PEOPLE_OPTIONS: ComboboxOption[] = [
    { value: 1, label: 'Ada Lovelace', data: { initials: 'AL', email: 'ada@example.com' } },
    { value: 2, label: 'Alan Turing', data: { initials: 'AT', email: 'alan@example.com' } },
    { value: 3, label: 'Grace Hopper', data: { initials: 'GH', email: 'grace@example.com' } },
];

/** The open list, the closed button with a value, a grouped searchable list, a row of the page's own as the trigger, and people drawn by the slots. */
export const comboboxStories: ComboboxStory[] = [
    {
        name: 'Open',
        args: {
            open: true,
            options: OPTIONS,
            value: 'banana',
            placeholder: 'Select…',
        },
    },
    {
        name: 'ClosedWithValue',
        args: {
            open: false,
            options: OPTIONS,
            value: 'banana',
            placeholder: 'Select…',
        },
    },
    {
        name: 'OpenGrouped',
        args: {
            open: true,
            options: GROUPED_OPTIONS,
            value: 'amount',
            placeholder: 'Select field…',
            searchable: true,
            filterLocally: true,
        },
    },
    {
        name: 'OpenCustomTrigger',
        args: {
            open: true,
            options: GROUPED_OPTIONS,
            value: null,
            placeholder: 'Select…',
            searchable: true,
            filterLocally: true,
            triggerRow: { title: 'Add Field', hint: 'From ObjectDefinition' },
        },
    },
    {
        name: 'OpenWithPeople',
        args: {
            open: true,
            options: PEOPLE_OPTIONS,
            value: 2,
            placeholder: 'Search for a user…',
            withPeople: true,
        },
    },
];
