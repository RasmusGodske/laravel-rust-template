import { router } from '@inertiajs/vue3';
import { describe, expect, it, vi } from 'vitest';
import { useGuestSend } from './useGuestSend';

vi.mock('@inertiajs/vue3', () => ({ router: { visit: vi.fn() } }));

type Visit = { onStart: () => void; onFinish: () => void };

function lastVisit(): Visit {
    const calls = vi.mocked(router.visit).mock.calls;
    return calls[calls.length - 1][1] as unknown as Visit;
}

describe('useGuestSend', () => {
    it('says it is sending from the start of the request to its end, and counts the answer', () => {
        const { send, sending, answerCount } = useGuestSend();
        expect(sending.value).toBe(false);

        send('/somewhere', { email: 'a@example.com' });
        lastVisit().onStart();
        expect(sending.value).toBe(true);
        expect(answerCount.value).toBe(0);

        lastVisit().onFinish();
        expect(sending.value).toBe(false);
        expect(answerCount.value).toBe(1);
    });
});
