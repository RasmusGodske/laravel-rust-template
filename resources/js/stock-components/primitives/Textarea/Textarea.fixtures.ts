/**
 * Textarea's fixtures: its states as plain data, which the page's artboards and the tests render. `value` is the
 * textarea's value (its v-model); `rows` fixes the height it starts at, so every render is the same height.
 */
export interface TextareaStoryArgs {
    value?: string;
    placeholder?: string;
    rows?: number;
    invalid?: boolean;
    disabled?: boolean;
}

interface TextareaStory {
    name: string;
    args: TextareaStoryArgs;
}

/**
 * Textarea axes: `invalid` (error state) and `disabled`. We cover the empty
 * placeholder default, a filled multi-line value, and the invalid and disabled
 * states. A fixed `rows` keeps both renders the same height.
 */
export const textareaStories: TextareaStory[] = [
    { name: 'Default', args: { placeholder: 'Add a note…', rows: 3 } },
    { name: 'WithValue', args: { value: 'Notes from the quarterly review.', rows: 3 } },
    { name: 'Invalid', args: { value: 'Too short', rows: 3, invalid: true } },
    { name: 'Disabled', args: { value: 'Locked while processing', rows: 3, disabled: true } },
];
