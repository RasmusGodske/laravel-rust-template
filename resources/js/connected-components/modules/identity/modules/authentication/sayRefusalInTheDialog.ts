import type { Ref } from 'vue';

/** What the page keeps about the last try. */
export interface RefusalState {
    problem: Ref<'verify_first' | 'did_not_work' | null>;
    processing: Ref<boolean>;
}

/**
 * A refusal the server answers without a page (a wrong authenticator code is a 422) is said in the dialog where it was typed: the default window
 * for such an answer is stopped, the try is said not to have worked, and the page is not busy any more.
 */
export function sayRefusalInTheDialog(event: { preventDefault: () => void }, state: RefusalState): void {
    event.preventDefault();
    state.problem.value = 'did_not_work';
    state.processing.value = false;
}
