import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAPasskey } from './factorRequests';

const routes = { optionsUrl: '/options', completeUrl: '/complete' };

function answerOptions(get: () => Promise<unknown>) {
    vi.stubGlobal(
        'fetch',
        vi.fn(
            async () =>
                new Response(JSON.stringify({ publicKey: { challenge: 'AAAA', allowCredentials: [] } }), {
                    status: 200,
                }),
        ),
    );
    vi.stubGlobal('navigator', { credentials: { get } });
}

afterEach(() => vi.unstubAllGlobals());

describe('useAPasskey', () => {
    it('answers "did not work", and throws nothing, when the browser rejects the request (the person cancelled, or it was dropped)', async () => {
        answerOptions(() => Promise.reject(new DOMException('cancelled', 'NotAllowedError')));
        await expect(useAPasskey(routes, {}, () => ({}))).resolves.toEqual({ ok: false, status: 0, data: null });
    });

    it('answers "did not work" when the browser gives no credential', async () => {
        answerOptions(() => Promise.resolve(null));
        await expect(useAPasskey(routes, {}, () => ({}))).resolves.toEqual({ ok: false, status: 0, data: null });
    });
});
