import userEvent from '@testing-library/user-event';
import { render, screen, within } from '@testing-library/vue';
import { reactive } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { ComponentEnvironmentKey } from '@/stock-components/lib/componentEnvironment';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import {
    securityNoFactorsFixture,
    securityFixture,
    securityStaleFixture,
    securityWithAccountLinksFixture,
} from '@/domain-components/modules/identity/modules/authentication/pages/SecurityPurePage/SecurityPurePage.fixtures';

const posts: Array<{ ok: boolean }> = [];
const page = reactive<{ props: { problem?: string | null } }>({ props: {} });
const visit = vi.fn();
vi.mock('@inertiajs/vue3', () => ({
    router: { on: () => () => {}, visit: (...args: unknown[]) => visit(...args), reload: vi.fn(), post: vi.fn() },
    usePage: () => page,
}));
vi.mock('@/connected-components/modules/identity/modules/authentication/factorRequests', async (importActual) => ({
    ...(await importActual<
        typeof import('@/connected-components/modules/identity/modules/authentication/factorRequests')
    >()),
    postJson: vi.fn(async () => posts.shift() ?? { ok: true, status: 200, data: null }),
    makeAPasskey: vi.fn(),
    useAPasskey: vi.fn(),
}));

import { useToasts } from '@/stock-components/lib/toasts';
import {
    makeAPasskey,
    useAPasskey,
} from '@/connected-components/modules/identity/modules/authentication/factorRequests';
import Security from './Security.vue';

const connectedMount = () =>
    render(Security, {
        props: { ...securityWithAccountLinksFixture, section: 'factors' },
        global: {
            provide: { [ComponentEnvironmentKey as symbol]: { ...desktopEnvironment(), viewport: document.body } },
        },
    });

const mount = (attrs: Record<string, unknown> = {}) =>
    render(Security, {
        props: { ...securityNoFactorsFixture, section: 'factors' },
        attrs,
        global: {
            provide: { [ComponentEnvironmentKey as symbol]: { ...desktopEnvironment(), viewport: document.body } },
        },
    });

describe('Security (the connected page)', () => {
    it('starts connecting a company login with a POST to the address the server named, so a link in a mail cannot start it', async () => {
        visit.mockClear();
        connectedMount();
        await userEvent.click(screen.getByRole('button', { name: 'Connect Staff' }));
        expect(visit).toHaveBeenCalledWith(
            '/app/settings/security/oidc/staff/link',
            expect.objectContaining({ method: 'post' }),
        );
    });

    it('asks for a passkey the device can find with no address only where passkeys are a way to sign in', async () => {
        const asked = async (methods: Array<{ key: string; label: string; description: string; links: [] }>) => {
            vi.mocked(makeAPasskey).mockClear();
            vi.mocked(makeAPasskey).mockResolvedValue({ ok: false, status: 0, data: null });
            const view = render(Security, {
                props: { ...securityNoFactorsFixture, sign_in_methods: methods, section: 'factors' },
                global: {
                    provide: {
                        [ComponentEnvironmentKey as symbol]: { ...desktopEnvironment(), viewport: document.body },
                    },
                },
            });
            await userEvent.click(screen.getAllByText('Set up')[0]!);
            await userEvent.click(screen.getAllByRole('button', { name: 'Create passkey' })[0]!);
            await userEvent.type(await screen.findByLabelText(/Name this passkey/), 'Phone');
            await userEvent.keyboard('{Enter}');
            await vi.waitFor(() => expect(makeAPasskey).toHaveBeenCalled());
            const options = vi.mocked(makeAPasskey).mock.calls[0]![1];
            view.unmount();
            return options;
        };
        expect(await asked([{ key: 'passkey', label: 'Passkey', description: 'A passkey.', links: [] }])).toEqual({
            discoverable: true,
        });
        expect(await asked([{ key: 'password', label: 'Password', description: 'A password.', links: [] }])).toEqual({
            discoverable: false,
        });
    });

    it('waits for the passkey being made with a plain Cancel, says nothing red when it is pressed, and a second try works', async () => {
        const waitsUntilDropped = (_r: unknown, _b: unknown, _c: unknown, how: { signal?: AbortSignal }) =>
            new Promise((resolve) =>
                how.signal?.addEventListener('abort', () =>
                    resolve({ ok: false, status: 0, data: null, stopped: 'cancelled' }),
                ),
            );
        vi.mocked(makeAPasskey).mockReset();
        vi.mocked(makeAPasskey).mockImplementationOnce(waitsUntilDropped as never);
        mount();
        await userEvent.click(screen.getAllByText('Set up')[0]!);
        await userEvent.click(screen.getAllByRole('button', { name: 'Create passkey' })[0]!);
        await userEvent.type(await screen.findByLabelText(/Name this passkey/), 'Phone');
        await userEvent.keyboard('{Enter}');
        expect(await screen.findByTestId('passkey-waiting')).toBeTruthy();
        await userEvent.click(screen.getByTestId('passkey-cancel'));
        await vi.waitFor(() => expect(screen.queryByTestId('passkey-waiting')).toBeNull());
        expect(document.body.textContent).not.toContain('did not work');

        vi.mocked(makeAPasskey).mockResolvedValueOnce({ ok: true, status: 200, data: null });
        await userEvent.click(screen.getAllByRole('button', { name: 'Create passkey' }).at(-1)!);
        await vi.waitFor(() => expect(makeAPasskey).toHaveBeenCalledTimes(2));
        // The second try was given its own signal, not the dropped one.
        const signals = vi.mocked(makeAPasskey).mock.calls.map((call) => (call[3] as { signal: AbortSignal }).signal);
        expect(signals[0]!.aborted).toBe(true);
        expect(signals[1]!.aborted).toBe(false);
    });

    it('waits for the passkey that proves it is you with a plain Cancel, says nothing red when it is pressed, and a second try works', async () => {
        const waitsUntilDropped = (_r: unknown, _b: unknown, _c: unknown, how: { signal?: AbortSignal }) =>
            new Promise((resolve) =>
                how.signal?.addEventListener('abort', () =>
                    resolve({ ok: false, status: 0, data: null, stopped: 'cancelled' }),
                ),
            );
        vi.mocked(useAPasskey).mockReset();
        vi.mocked(useAPasskey).mockImplementationOnce(waitsUntilDropped as never);
        render(Security, {
            props: { ...securityStaleFixture, section: 'factors' },
            global: {
                provide: { [ComponentEnvironmentKey as symbol]: { ...desktopEnvironment(), viewport: document.body } },
            },
        });
        await userEvent.click(screen.getByRole('button', { name: 'Use passkey' }));
        expect(await screen.findByTestId('passkey-waiting')).toBeTruthy();
        await userEvent.click(screen.getByTestId('passkey-cancel'));
        await vi.waitFor(() => expect(screen.queryByTestId('passkey-waiting')).toBeNull());
        expect(document.body.textContent).not.toContain('did not work');
        expect(screen.getByRole('button', { name: 'Use passkey' })).toBeTruthy();

        vi.mocked(useAPasskey).mockResolvedValueOnce({ ok: true, status: 200, data: null });
        await userEvent.click(screen.getByRole('button', { name: 'Use passkey' }));
        await vi.waitFor(() => expect(useAPasskey).toHaveBeenCalledTimes(2));
        const signals = vi.mocked(useAPasskey).mock.calls.map((call) => (call[3] as { signal: AbortSignal }).signal);
        expect(signals[0]!.aborted).toBe(true);
        expect(signals[1]!.aborted).toBe(false);
    });

    it('keeps the email code dialog open and says so when a resend fails, and says it was sent only when it was', async () => {
        posts.push({ ok: true }); // the first code is sent: the dialog opens
        mount();
        await userEvent.click(screen.getAllByText('Set up')[1]!);
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText(/We sent a code to/)).toBeTruthy();

        posts.push({ ok: false }); // the resend fails
        await userEvent.click(within(dialog).getByRole('button', { name: 'Send again' }));
        await vi.waitFor(() => expect(within(dialog).getByText('That did not work. Try again.')).toBeTruthy());
        expect(screen.queryByRole('dialog')).not.toBeNull();
        expect(within(dialog).queryByText(/We sent it again/)).toBeNull();
        expect(useToasts().toasts.map((toast) => toast.message)).toEqual([]);
    });

    it('keeps the try that failed here apart from the words the server sent (the shell passes its own `problem`)', async () => {
        posts.push({ ok: true });
        mount({ problem: 'Words from the server.' });
        await userEvent.click(screen.getAllByText('Set up')[1]!);
        const dialog = await screen.findByRole('dialog');
        posts.push({ ok: false });
        await userEvent.click(within(dialog).getByRole('button', { name: 'Send again' }));
        // The failed resend is the page's own finding, and the shell's attribute did not replace it.
        await vi.waitFor(() => expect(within(dialog).getByText('That did not work. Try again.')).toBeTruthy());
    });

    it('says a rejected request did not work, where it was sent', async () => {
        render(Security, {
            props: { ...securityFixture, section: 'tokens' },
            global: {
                provide: { [ComponentEnvironmentKey as symbol]: { ...desktopEnvironment(), viewport: document.body } },
            },
        });
        visit.mockClear();
        await userEvent.click(screen.getAllByRole('button', { name: 'Revoke' })[0]!);
        const confirm = await screen.findByRole('alertdialog');
        await userEvent.click(within(confirm).getByRole('button', { name: 'Revoke' }));
        const options = visit.mock.calls.at(-1)![1] as { onError: () => void };
        options.onError();
        await vi.waitFor(() => expect(screen.getAllByText('That did not work. Try again.').length).toBeGreaterThan(0));
    });

    it('shows the same words from the server again when a new answer comes after they were dismissed', async () => {
        page.props.problem = 'That code did not work.';
        render(Security, {
            props: { ...securityNoFactorsFixture, section: 'tokens' },
            global: {
                provide: { [ComponentEnvironmentKey as symbol]: { ...desktopEnvironment(), viewport: document.body } },
            },
        });
        expect(screen.getByText('That code did not work.')).toBeTruthy();
        await userEvent.click(screen.getAllByRole('button', { name: 'Create API token' })[0]!);
        const dialog = await screen.findByRole('dialog');
        // Opening the dialog dismissed what was said before it.
        expect(within(dialog).queryByText('That code did not work.')).toBeNull();
        await userEvent.type(within(dialog).getByLabelText(/^Token name/), 'ci');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Create API token' }));
        const options = visit.mock.calls.at(-1)![1] as { onFinish: () => void };
        options.onFinish();
        // The answer to that request says the same words: they are new, and show.
        await vi.waitFor(() => expect(within(dialog).getByText('That code did not work.')).toBeTruthy());
        page.props.problem = null;
    });
});
