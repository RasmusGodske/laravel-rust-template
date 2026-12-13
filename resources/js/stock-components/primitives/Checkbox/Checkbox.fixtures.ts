/**
 * Checkbox's fixtures: its meaningful states as plain data, which the page's artboards and the tests render.
 * `checked` is the box's value (its v-model).
 */
export interface CheckboxStoryArgs {
    checked?: boolean;
    invalid?: boolean;
    disabled?: boolean;
}

interface CheckboxStory {
    name: string;
    args: CheckboxStoryArgs;
}

/**
 * Checkbox axes: the boolean value (unchecked | checked), `invalid` (error
 * state), and `disabled`. We cover the checked/unchecked baseline, each modifier
 * on both values, and the disabled+checked combination.
 */
export const checkboxStories: CheckboxStory[] = [
    { name: 'Unchecked', args: { checked: false } },
    { name: 'Checked', args: { checked: true } },
    { name: 'InvalidUnchecked', args: { checked: false, invalid: true } },
    { name: 'InvalidChecked', args: { checked: true, invalid: true } },
    { name: 'DisabledUnchecked', args: { checked: false, disabled: true } },
    { name: 'DisabledChecked', args: { checked: true, disabled: true } },
];
