/**
 * ChatComposer's fixtures: its states (empty, a draft, sending, disabled, stoppable while streaming), as plain data,
 * which the page's artboards and the tests render. `draft` is the text already in the box (its v-model).
 */
export interface ChatComposerStoryArgs {
    /** Seeds the v-model draft text. */
    draft: string;
    placeholder?: string;
    disabled?: boolean;
    sending?: boolean;
    stoppable?: boolean;
}

interface ChatComposerStory {
    name: string;
    args: ChatComposerStoryArgs;
}

/**
 * ChatComposer axes: an empty vs. populated draft, the busy `sending` state
 * (spinner), the whole-composer `disabled` state, and `:stoppable` while
 * `sending` (AI streaming — the send button becomes a stop button; the
 * combination is the only one where `stoppable` renders differently from the
 * plain default, so that's the state this fixture captures).
 */
export const chatComposerStories: ChatComposerStory[] = [
    { name: 'Empty', args: { draft: '' } },
    { name: 'WithDraft', args: { draft: "Let's ship the login fix today." } },
    { name: 'Sending', args: { draft: 'Checking the settings now…', sending: true } },
    { name: 'Disabled', args: { draft: '', disabled: true } },
    { name: 'Stoppable', args: { draft: '', stoppable: true, sending: true } },
];
