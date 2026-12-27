import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';

const visit = vi.fn();
vi.mock('@inertiajs/vue3', () => ({ router: { visit: (...args: unknown[]) => visit(...args) } }));
vi.mock('@/connected-components/modules/identity/modules/authentication/factorRequests', () => ({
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
        expect(vi.mocked(useAPasskey).mock.calls[0]![3]).toMatchObject({ conditional: false });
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
});
