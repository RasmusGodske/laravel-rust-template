import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAPasskey, useAPasskey, useWaitingForAPasskey } from './factorRequests';

const routes = { optionsUrl: '/options', completeUrl: '/complete' };
const gone = { ok: false, status: 0, data: null };

/** The server's options for both ceremonies, with the time it states, and the browser's call, which the test decides. */
function answerOptions(call: (options: { signal?: AbortSignal }) => Promise<unknown>, timeout = 300_000) {
    vi.stubGlobal(
        'fetch',
        vi.fn(
            async () =>
                new Response(
                    JSON.stringify({
                        publicKey: { challenge: 'AAAA', user: { id: 'AAAA' }, allowCredentials: [], timeout },
                    }),
                    { status: 200 },
                ),
        ),
    );
    const asked = vi.fn((options: { signal?: AbortSignal }) => call(options));
    vi.stubGlobal('navigator', { credentials: { get: asked, create: asked } });
    return asked;
}

/** A browser call that never answers, whatever happens to its window, the way some browsers and password managers behave. */
const neverAnswers = () => new Promise<never>(() => {});

const ceremonies = [
    ['useAPasskey', (how?: { signal?: AbortSignal }) => useAPasskey(routes, {}, () => ({}), how)],
    ['makeAPasskey', (how?: { signal?: AbortSignal }) => makeAPasskey(routes, {}, () => ({}), how)],
] as const;

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe.each(ceremonies)('%s', (_name, ceremony) => {
    it('answers that it was refused, and throws nothing, when the browser rejects the request or gives no credential', async () => {
        answerOptions(() => Promise.reject(new DOMException('closed', 'NotAllowedError')));
        await expect(ceremony()).resolves.toEqual({ ...gone, stopped: 'refused' });
        answerOptions(() => Promise.resolve(null));
        await expect(ceremony()).resolves.toEqual({ ...gone, stopped: 'refused' });
    });

    it('that never gets an answer from the browser ends when Cancel drops it, and drops the browser request too', async () => {
        const asked = answerOptions(neverAnswers);
        const cancel = new AbortController();
        const answer = ceremony({ signal: cancel.signal });
        await vi.advanceTimersByTimeAsync(1000);
        expect(asked).toHaveBeenCalledOnce();
        const browser = asked.mock.calls[0]![0].signal!;
        expect(browser.aborted).toBe(false);
        cancel.abort();
        await expect(answer).resolves.toEqual({ ...gone, stopped: 'cancelled' });
        expect(browser.aborted).toBe(true);
    });

    it('that never gets an answer from the browser gives up after the time the options state', async () => {
        const asked = answerOptions(neverAnswers, 45_000);
        const answer = ceremony();
        await vi.advanceTimersByTimeAsync(44_000);
        expect(asked.mock.calls[0]![0].signal!.aborted).toBe(false);
        await vi.advanceTimersByTimeAsync(2_000);
        await expect(answer).resolves.toEqual({ ...gone, stopped: 'timed_out' });
        expect(asked.mock.calls[0]![0].signal!.aborted).toBe(true);
    });

    it('is cancelled, with no request to the browser, when Cancel came before the options did', async () => {
        const asked = answerOptions(neverAnswers);
        const cancel = new AbortController();
        cancel.abort();
        await expect(ceremony({ signal: cancel.signal })).resolves.toEqual({ ...gone, stopped: 'cancelled' });
        expect(asked).not.toHaveBeenCalled();
    });

    it('works on a second try after one that was cancelled or timed out', async () => {
        const asked = answerOptions(neverAnswers, 10_000);
        const cancel = new AbortController();
        const first = ceremony({ signal: cancel.signal });
        await vi.advanceTimersByTimeAsync(100);
        cancel.abort();
        await first;
        const second = ceremony();
        await vi.advanceTimersByTimeAsync(11_000);
        await expect(second).resolves.toMatchObject({ stopped: 'timed_out' });
        // The third finds the browser answering again: the earlier requests left nothing behind.
        asked.mockImplementation(() => Promise.resolve(null));
        await expect(ceremony()).resolves.toMatchObject({ stopped: 'refused' });
        expect(asked).toHaveBeenCalledTimes(3);
    });
});

describe('useWaitingForAPasskey', () => {
    it('is waiting while the request is, Cancel ends it, and the next try starts clean', async () => {
        answerOptions(neverAnswers);
        const { waiting, cancel, run } = useWaitingForAPasskey();
        expect(waiting.value).toBe(false);
        const first = run((how) => useAPasskey(routes, {}, () => ({}), how));
        await vi.advanceTimersByTimeAsync(100);
        expect(waiting.value).toBe(true);
        cancel();
        await expect(first).resolves.toMatchObject({ stopped: 'cancelled' });
        expect(waiting.value).toBe(false);
        const second = run((how) => useAPasskey(routes, {}, () => ({}), how));
        await vi.advanceTimersByTimeAsync(100);
        expect(waiting.value).toBe(true);
        cancel();
        await second;
        expect(waiting.value).toBe(false);
    });

    it('lets a second try replace one still waiting, which is cancelled and does not turn waiting off for the new one', async () => {
        answerOptions(neverAnswers);
        const { waiting, cancel, run } = useWaitingForAPasskey();
        const first = run((how) => useAPasskey(routes, {}, () => ({}), how));
        await vi.advanceTimersByTimeAsync(100);
        const second = run((how) => useAPasskey(routes, {}, () => ({}), how));
        await expect(first).resolves.toMatchObject({ stopped: 'cancelled' });
        expect(waiting.value).toBe(true);
        cancel();
        await second;
        expect(waiting.value).toBe(false);
    });
});
