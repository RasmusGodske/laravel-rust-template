/**
 * Button's fixtures: its meaningful states as plain data, which the page's artboards and the tests render. `label` is
 * the button's text (its default slot); `before` and `after` put it in a sentence for the inline size.
 */
export type ButtonVariant = 'default' | 'secondary' | 'outline' | 'destructive' | 'ghost' | 'link';
export type ButtonSize = 'default' | 'sm' | 'lg' | 'inline';

export interface ButtonStoryArgs {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    disabled?: boolean;
    label: string;
    /** Running text rendered before the button (inline-size stories only; not a prop). */
    before?: string;
    /** Running text rendered after the button (inline-size stories only; not a prop). */
    after?: string;
}

interface ButtonStory {
    name: string;
    args: ButtonStoryArgs;
}

/**
 * The states Button varies on: the variant taxonomy (default = brand-gradient
 * primary), the two cross-cutting affordances (loading, disabled), and the
 * `inline` size shown in a sentence.
 */
export const buttonStories: ButtonStory[] = [
    { name: 'Primary', args: { variant: 'default', label: 'Save changes' } },
    { name: 'Secondary', args: { variant: 'secondary', label: 'Cancel' } },
    { name: 'Destructive', args: { variant: 'destructive', label: 'Delete' } },
    { name: 'Loading', args: { loading: true, label: 'Saving…' } },
    { name: 'Disabled', args: { disabled: true, label: 'Disabled' } },
    // size="inline" — an action link inside running text: no box, inherits the
    // sentence's font size and line height, baseline-aligned.
    { name: 'InlineLink', args: { variant: 'link', size: 'inline', label: 'Discount', before: 'Reads List price, ', after: ' and Quantity.' } },
];
