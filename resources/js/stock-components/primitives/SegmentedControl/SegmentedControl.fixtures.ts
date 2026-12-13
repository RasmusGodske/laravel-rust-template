/**
 * SegmentedControl's fixtures: its meaningful states as plain data, which the page's artboards and the tests render.
 * `model` is the chosen option's value (the v-model).
 */
export interface SegmentedControlOption {
    value: string;
    label: string;
    disabled?: boolean;
}

export interface SegmentedControlStoryArgs {
    options: SegmentedControlOption[];
    ariaLabel: string;
    size?: 'sm' | 'default';
    disabled?: boolean;
    /** The selected option value (seeds the required v-model). */
    model: string;
}

interface SegmentedControlStory {
    name: string;
    args: SegmentedControlStoryArgs;
}

const viewOptions: SegmentedControlOption[] = [
    { value: 'list', label: 'List' },
    { value: 'grid', label: 'Grid' },
    { value: 'board', label: 'Board' },
];

/**
 * SegmentedControl axes: which segment is selected (the raised one),
 * `size` (sm | default — button height), the whole-control `disabled` state,
 * and a per-option `disabled` segment.
 */
export const segmentedControlStories: SegmentedControlStory[] = [
    { name: 'Default', args: { options: viewOptions, ariaLabel: 'View', model: 'list' } },
    { name: 'SecondSelected', args: { options: viewOptions, ariaLabel: 'View', model: 'grid' } },
    { name: 'Small', args: { options: viewOptions, ariaLabel: 'View', size: 'sm', model: 'list' } },
    { name: 'Disabled', args: { options: viewOptions, ariaLabel: 'View', disabled: true, model: 'list' } },
    {
        name: 'OptionDisabled',
        args: {
            options: [
                { value: 'list', label: 'List' },
                { value: 'grid', label: 'Grid' },
                { value: 'board', label: 'Board', disabled: true },
            ],
            ariaLabel: 'View',
            model: 'list',
        },
    },
];
