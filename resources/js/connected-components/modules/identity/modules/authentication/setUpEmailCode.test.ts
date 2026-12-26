import { ref } from 'vue';
import { describe, expect, it } from 'vitest';
import { setUpEmailCode, type EmailCodeSetupState } from './setUpEmailCode';

const state = (sent: boolean): EmailCodeSetupState => ({ emailCodeSent: ref(sent), problem: ref(null) });

describe('setUpEmailCode', () => {
    it('opens the dialog when the first code was sent', async () => {
        const now = state(false);
        await setUpEmailCode(async () => ({ ok: true }), now);
        expect(now.emailCodeSent.value).toBe(true);
        expect(now.problem.value).toBeNull();
    });

    it('says so when the first send fails, and opens nothing', async () => {
        const now = state(false);
        await setUpEmailCode(async () => ({ ok: false }), now);
        expect(now.emailCodeSent.value).toBe(false);
        expect(now.problem.value).toBe('did_not_work');
    });

    it('leaves the dialog open when a resend fails, and says so', async () => {
        const now = state(true);
        await setUpEmailCode(async () => ({ ok: false }), now);
        expect(now.emailCodeSent.value).toBe(true);
        expect(now.problem.value).toBe('did_not_work');
    });
});
