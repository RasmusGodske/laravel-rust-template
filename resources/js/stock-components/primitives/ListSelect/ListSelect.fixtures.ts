/**
 * ListSelect's fixtures: the lists it shows, as plain data, which the page's artboards and the tests render. `value`
 * is the chosen option (the v-model); `detailedOptions` carry a line of text under each name, for a row drawn in the
 * `#option` slot.
 */
export interface ListSelectStoryArgs {
    options: { value: number; label: string; disabled?: boolean }[];
    value?: number | null;
    heading?: string;
    height?: string;
}

interface ListSelectStory {
    name: string;
    args: ListSelectStoryArgs;
}

const OPTIONS = [
    { value: 1, label: 'Orders This Year' },
    { value: 2, label: 'Signed Contracts Q4', disabled: true },
    { value: 3, label: 'Team Revenue' },
];

export const listSelectStories: ListSelectStory[] = [
    { name: 'Default', args: { options: OPTIONS, heading: 'Select Data Source', height: '186px' } },
    { name: 'WithSelection', args: { options: OPTIONS, value: 3, heading: 'Select Data Source', height: '186px' } },
];

/** Options with a line under the name, for a list whose rows say more than a label. */
export const detailedOptions: { value: number; label: string; description: string; fields: number; disabled?: boolean }[] = [
    { value: 1, label: 'Orders This Year', description: 'Every order placed since January.', fields: 12 },
    { value: 2, label: 'Signed Contracts Q4', description: 'Contracts signed in the last quarter.', fields: 8, disabled: true },
    { value: 3, label: 'Team Revenue', description: 'Revenue per team, by month.', fields: 5 },
];
