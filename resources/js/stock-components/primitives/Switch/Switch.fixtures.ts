/**
 * Switch's fixtures: its states (off and on, each also invalid and disabled) as plain data, which the page's artboards
 * and the tests render. `checked` is the switch's value (its v-model).
 */
export interface SwitchStoryArgs {
    checked?: boolean;
    invalid?: boolean;
    disabled?: boolean;
}

interface SwitchStory {
    name: string;
    args: SwitchStoryArgs;
}

/**
 * Switch axes: the boolean value (off | on), `invalid` (error state), and
 * `disabled`. We cover the on/off baseline, each modifier on both values, and the
 * disabled+on combination (the most visually distinct disabled state).
 */
export const switchStories: SwitchStory[] = [
    { name: 'Off', args: { checked: false } },
    { name: 'On', args: { checked: true } },
    { name: 'InvalidOff', args: { checked: false, invalid: true } },
    { name: 'InvalidOn', args: { checked: true, invalid: true } },
    { name: 'DisabledOff', args: { checked: false, disabled: true } },
    { name: 'DisabledOn', args: { checked: true, disabled: true } },
];
