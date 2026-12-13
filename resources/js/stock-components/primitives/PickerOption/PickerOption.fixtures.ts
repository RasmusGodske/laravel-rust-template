/**
 * PickerOption's fixtures: its meaningful states as plain data, which the page's artboards and the tests render.
 * The slots are drawn from plain strings: `leading` is the initials in a small tile, `trailing` the label of a Badge.
 */
export interface PickerOptionStoryArgs {
    name: string;
    secondary?: string;
    query?: string;
    selected?: boolean;
    active?: boolean;
    /** Initials drawn in the leading slot; none leaves the slot empty. */
    leading?: string;
    /** Label of the Badge in the trailing slot; none leaves the slot empty. */
    trailing?: string;
    /** Width of the frame the option sits in, so truncation is deterministic. */
    width: string;
}

interface PickerOptionStory {
    name: string;
    args: PickerOptionStoryArgs;
}

export const pickerOptionStories: PickerOptionStory[] = [
    { name: 'Default', args: { name: 'Nordlys Biler', leading: 'NB', width: 'w-80' } },
    { name: 'NameOnly', args: { name: 'Nordlys Biler', width: 'w-80' } },
    {
        name: 'WithSecondLine',
        args: { name: 'Nordlys Biler', secondary: 'Aarhus, Denmark', leading: 'NB', width: 'w-80' },
    },
    { name: 'WithMatch', args: { name: 'Østerlund Ejendomme', query: 'oster', leading: 'ØE', width: 'w-80' } },
    { name: 'WithBadge', args: { name: 'Nordlys Biler', leading: 'NB', trailing: 'Active', width: 'w-80' } },
    { name: 'Selected', args: { name: 'Nordlys Biler', leading: 'NB', trailing: 'Active', selected: true, width: 'w-80' } },
    { name: 'ActiveRow', args: { name: 'Nordlys Biler', leading: 'NB', active: true, width: 'w-80' } },
    {
        name: 'LongName',
        args: {
            name: 'Østerlund Ejendomme og Forvaltning af Erhvervsejendomme Danmark ApS',
            secondary: 'A very long second line that cannot fit on one line in a narrow list',
            leading: 'ØE',
            trailing: 'Onboarding',
            selected: true,
            width: 'w-80',
        },
    },
];
