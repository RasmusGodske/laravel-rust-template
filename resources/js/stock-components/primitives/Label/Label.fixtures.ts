/**
 * Label's fixtures: its states as plain data, which the page's artboards and the tests render. `label` is the label's
 * text (its default slot).
 */
export interface LabelStoryArgs {
    required?: boolean;
    label: string;
}

interface LabelStory {
    name: string;
    args: LabelStoryArgs;
}

/**
 * Label varies on one axis: `required` (renders the asterisk marker). We cover
 * the default (no marker) and the required state, with realistic field labels.
 */
export const labelStories: LabelStory[] = [
    { name: 'Default', args: { label: 'Email address' } },
    { name: 'Required', args: { required: true, label: 'Project name' } },
];
