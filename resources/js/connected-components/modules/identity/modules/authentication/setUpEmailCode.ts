import type { Ref } from 'vue';

/** What the page keeps about setting up email codes. */
export interface EmailCodeSetupState {
    /** Set once a code has been sent: it opens the dialog that asks for it. */
    emailCodeSent: Ref<boolean>;
    problem: Ref<'verify_first' | 'did_not_work' | null>;
}

/**
 * Asks for a code to be mailed. A failed send (the first or a resend) says so and never closes a dialog that is open: `emailCodeSent` only ever goes
 * from false to true here.
 */
export async function setUpEmailCode(post: () => Promise<{ ok: boolean }>, state: EmailCodeSetupState): Promise<void> {
    const answer = await post();
    if (answer.ok) state.emailCodeSent.value = true;
    state.problem.value = answer.ok ? null : 'did_not_work';
}
