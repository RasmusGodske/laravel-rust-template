/**
 * PickerInput's fixtures: its states (empty, chosen, required, invalid, disabled, open) as plain data, which the
 * page's artboards and the tests render. Each sits in a form field, which says whether it is required and so whether
 * it can be cleared; `rows` are the records in its list when open.
 */
import { pickerStoryRows, type PickerStoryRow } from '../PickerPopover/PickerPopover.fixtures';

export interface PickerInputStoryArgs {
    label: string;
    required: boolean;
    error?: string;
    /** The chosen record's name; none leaves the input empty. */
    name?: string;
    secondary?: string;
    /** Initials of the leading tile. */
    leading?: string;
    /** Label of the trailing Badge. */
    trailing?: string;
    placeholder?: string;
    disabled?: boolean;
    open: boolean;
    /** The rows in the open popover. */
    rows: PickerStoryRow[];
    selectedId?: number | null;
}

interface PickerInputStory {
    name: string;
    args: PickerInputStoryArgs;
}

const base = { label: 'Company', required: false, open: false, rows: pickerStoryRows(5) };

export const pickerInputStories: PickerInputStory[] = [
    { name: 'Empty', args: { ...base } },
    { name: 'CustomPlaceholder', args: { ...base, placeholder: 'Choose a company' } },
    { name: 'OptionalWithValue', args: { ...base, name: 'Nordlys Biler', leading: 'NB' } },
    { name: 'RequiredWithValue', args: { ...base, required: true, name: 'Nordlys Biler', leading: 'NB' } },
    {
        name: 'WithSecondLineAndBadge',
        args: { ...base, name: 'Nordlys Biler', secondary: 'Aarhus', leading: 'NB', trailing: 'Active', required: true },
    },
    {
        name: 'VeryLongName',
        args: {
            ...base,
            name: 'Østerlund Ejendomme og Forvaltning af Erhvervsejendomme Danmark ApS',
            secondary: 'Copenhagen',
            leading: 'ØD',
            trailing: 'Onboarding',
        },
    },
    { name: 'Invalid', args: { ...base, required: true, error: 'Choose a company' } },
    { name: 'Disabled', args: { ...base, name: 'Nordlys Biler', leading: 'NB', disabled: true } },
    { name: 'OpenFiveRows', args: { ...base, open: true } },
    {
        name: 'OpenFiftySixRowsWithValue',
        args: { ...base, open: true, name: 'Company 3', leading: 'O3', rows: pickerStoryRows(56), selectedId: 3 },
    },
];
