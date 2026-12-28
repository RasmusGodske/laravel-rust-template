import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';

const visit = vi.fn();
vi.mock('@inertiajs/vue3', () => ({ router: { visit: (...args: unknown[]) => visit(...args) } }));
vi.mock('@/connected-components/modules/identity/modules/authentication/factorRequests', async (importActual) => ({
    ...(await importActual<
        typeof import('@/connected-components/modules/identity/modules/authentication/factorRequests')
    >()),
    useAPasskey: vi.fn(),
}));

import { useAPasskey } from '@/connected-components/modules/identity/modules/authentication/factorRequests';
import PasskeySignInPart from './PasskeySignInPart.vue';

const mount = () =>
    render(PasskeySignInPart, {
        props: { data: {}, email: '', primary: false, answerCount: 0, componentEnvironment: desktopEnvironment() },
    });

afterEach(() => {
    vi.mocked(useAPasskey).mockReset();
    visit.mockReset();
    vi.unstubAllGlobals();
});

describe('PasskeySignInPart (the connected twin)', () => {
    it('signs in with the passkey the button asks for, and goes where the server says', async () => {
        vi.mocked(useAPasskey).mockResolvedValue({ ok: true, status: 200, data: { to: '/app' } });
        mount();
        await userEvent.click(screen.getByRole('button', { name: 'Sign in with a passkey' }));
        expect(vi.mocked(useAPasskey).mock.calls[0]![3]).not.toHaveProperty('conditional');
        await vi.waitFor(() => expect(visit).toHaveBeenCalledWith('/app'));
    });

    it('says at the button that the passkey did not work, and nothing before', async () => {
        vi.mocked(useAPasskey).mockResolvedValue({ ok: false, status: 0, data: null });
        mount();
        expect(screen.queryByTestId('passkey-failed')).toBeNull();
        await userEvent.click(screen.getByRole('button', { name: 'Sign in with a passkey' }));
        expect((await screen.findByTestId('passkey-failed')).textContent).toContain('did not work');
        expect(visit).not.toHaveBeenCalled();
    });

    it('offers the passkey inside the email field where the browser can, says nothing when it is not used, and drops it when the form is sent', async () => {
        vi.stubGlobal('PublicKeyCredential', { isConditionalMediationAvailable: async () => true });
        vi.mocked(useAPasskey).mockResolvedValue({ ok: false, status: 0, data: null });
        mount();
        await vi.waitFor(() => expect(useAPasskey).toHaveBeenCalled());
        const how = vi.mocked(useAPasskey).mock.calls[0]![3] as { conditional: boolean; signal: AbortSignal };
        expect(how.conditional).toBe(true);
        // A conditional request that ends unused says nothing.
        await vi.waitFor(() => expect(screen.queryByTestId('passkey-failed')).toBeNull());
        expect(how.signal.aborted).toBe(false);
        document.dispatchEvent(new Event('submit'));
        expect(how.signal.aborted).toBe(true);
    });

    it('asks for nothing by itself where the browser cannot offer a passkey in a field', async () => {
        vi.stubGlobal('PublicKeyCredential', undefined);
        mount();
        await Promise.resolve();
        expect(useAPasskey).not.toHaveBeenCalled();
    });

    /** A request that waits for the browser's window until it is dropped by Cancel, as the real one does. */
    const waitsUntilDropped = (_routes: unknown, _body: unknown, _complete: unknown, how: { signal?: AbortSignal }) =>
        new Promise<{ ok: boolean; status: number; data: null; stopped?: string }>((resolve) =>
            how.signal?.addEventListener('abort', () =>
                resolve({ ok: false, status: 0, data: null, stopped: 'cancelled' }),
            ),
        );

    it('waits with a plain Cancel, gives the button back when it is pressed with no red text, and a second try works', async () => {
        vi.mocked(useAPasskey).mockImplementationOnce(waitsUntilDropped as never);
        mount();
        await userEvent.click(screen.getByRole('button', { name: 'Sign in with a passkey' }));
        expect(await screen.findByTestId('passkey-waiting')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Sign in with a passkey' })).toBeNull();
        await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(await screen.findByRole('button', { name: 'Sign in with a passkey' })).toBeTruthy();
        expect(screen.queryByTestId('passkey-waiting')).toBeNull();
        expect(screen.queryByTestId('passkey-failed')).toBeNull();

        vi.mocked(useAPasskey).mockResolvedValueOnce({ ok: true, status: 200, data: { to: '/app' } });
        await userEvent.click(screen.getByRole('button', { name: 'Sign in with a passkey' }));
        await vi.waitFor(() => expect(visit).toHaveBeenCalledWith('/app'));
    });

    it('says the passkey did not work when the time ran out, and offers the button again', async () => {
        vi.mocked(useAPasskey).mockResolvedValueOnce({ ok: false, status: 0, data: null, stopped: 'timed_out' });
        mount();
        await userEvent.click(screen.getByRole('button', { name: 'Sign in with a passkey' }));
        expect((await screen.findByTestId('passkey-failed')).textContent).toContain('did not work');
        expect(screen.getByRole('button', { name: 'Sign in with a passkey' })).toBeTruthy();
    });

    it('brings the offer inside the email field back after a try that was cancelled, and drops it while the button waits', async () => {
        vi.stubGlobal('PublicKeyCredential', { isConditionalMediationAvailable: async () => true });
        vi.mocked(useAPasskey).mockResolvedValue({ ok: false, status: 0, data: null });
        mount();
        await vi.waitFor(() => expect(useAPasskey).toHaveBeenCalledTimes(1));
        const offered = vi.mocked(useAPasskey).mock.calls[0]![3] as { signal: AbortSignal };
        vi.mocked(useAPasskey).mockImplementationOnce(waitsUntilDropped as never);
        await userEvent.click(screen.getByRole('button', { name: 'Sign in with a passkey' }));
        expect(offered.signal.aborted).toBe(true);
        await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }));
        await vi.waitFor(() => expect(useAPasskey).toHaveBeenCalledTimes(3));
        expect(vi.mocked(useAPasskey).mock.calls[2]![3]).toMatchObject({ conditional: true });
    });
});
