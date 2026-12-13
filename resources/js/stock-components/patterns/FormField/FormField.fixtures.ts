/**
 * FormField's fixtures: its states (label only, required, with a hint, with an error) as plain data, which the page's
 * artboards and the tests render. A field shows nothing without a control, so each wraps a text input; `placeholder` is
 * that input's.
 */
export interface FormFieldStoryArgs {
    /** The field label (FormField renders the <label for>). */
    label: string;
    /** Marks the field required (drives the marker + aria-required on the control). */
    required?: boolean;
    /** Helper text under the control, shown when there is no error. */
    hint?: string;
    /** Error message — when present, replaces the hint and flips the control invalid. */
    error?: string;
    /** Placeholder on the wrapped TextInput (so both sides render the same control text). */
    placeholder: string;
}

interface FormFieldStory {
    name: string;
    args: FormFieldStoryArgs;
}

/**
 * The states FormField varies on: the base label+control, the required marker,
 * the hint line, and the error state (alert message + invalid control).
 */
export const formFieldStories: FormFieldStory[] = [
    { name: 'Default', args: { label: 'Email', placeholder: 'you@example.com' } },
    { name: 'Required', args: { label: 'Email', required: true, placeholder: 'you@example.com' } },
    { name: 'WithHint', args: { label: 'Email', hint: "We'll never share it.", placeholder: 'you@example.com' } },
    { name: 'WithError', args: { label: 'Email', error: 'Enter a valid email address.', placeholder: 'you@example.com' } },
];
