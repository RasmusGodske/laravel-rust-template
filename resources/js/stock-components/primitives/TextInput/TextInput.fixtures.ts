/**
 * TextInput's fixtures: its states and adornments as plain data, which the page's artboards and the tests render.
 * `value` is the input's value (its v-model); `leading` and `trailing` are the text put in those slots.
 */
export interface TextInputStoryArgs {
    value?: string;
    placeholder?: string;
    size?: 'sm' | 'md';
    invalid?: boolean;
    disabled?: boolean;
    /** Plain-text leading adornment (rendered into the #leading slot). */
    leading?: string;
    /** Plain-text trailing adornment (rendered into the #trailing slot). */
    trailing?: string;
}

interface TextInputStory {
    name: string;
    args: TextInputStoryArgs;
}

/**
 * TextInput axes: `size` (sm | md), `invalid`, `disabled`, and the leading /
 * trailing adornment slots. We cover the empty placeholder default, a filled
 * value, the small size, invalid and disabled states, and each adornment.
 */
export const textInputStories: TextInputStory[] = [
    { name: 'Default', args: { placeholder: 'jane@example.com' } },
    { name: 'WithValue', args: { value: 'Jane Doe' } },
    { name: 'Small', args: { size: 'sm', placeholder: 'Search' } },
    { name: 'Invalid', args: { value: 'not-an-email', invalid: true } },
    { name: 'Disabled', args: { value: 'Read only', disabled: true } },
    { name: 'WithLeading', args: { value: '1500', leading: 'kr' } },
    { name: 'WithTrailing', args: { value: '50', trailing: '%' } },
];
