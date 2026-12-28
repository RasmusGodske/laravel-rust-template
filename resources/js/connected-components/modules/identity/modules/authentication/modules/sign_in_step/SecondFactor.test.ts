import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ComponentEnvironmentKey } from '@/stock-components/lib/componentEnvironment';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import {
    secondFactorFixture,
    secondFactorSetupFixture,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_step/modules/second_factor/pages/SecondFactorPurePage/SecondFactorPurePage.fixtures';

const visit = vi.fn();
vi.mock('@inertiajs/vue3', () => ({ router: { visit: (...args: unknown[]) => visit(...args) } }));
vi.mock('@/connected-components/modules/identity/modules/authentication/factorRequests', async (importActual) => ({
    ...(await importActual<
        typeof import('@/connected-components/modules/identity/modules/authentication/factorRequests')
    >()),
    useAPasskey: vi.fn(),
    makeAPasskey: vi.fn(),
}));
vi.mock('@/connected-components/modules/web_shell/modules/public/components/PublicLayout.vue', () => ({
    default: { render: () => null },
}));

import {
    makeAPasskey,
    useAPasskey,
} from '@/connected-components/modules/identity/modules/authentication/factorRequests';
import SecondFactor from './SecondFactor.vue';

const mount = (props: typeof secondFactorFixture) =>
    render(SecondFactor, {
        props,
        global: {
            provide: { [ComponentEnvironmentKey as symbol]: { ...desktopEnvironment(), viewport: document.body } },
        },
    });

/** A request that waits for the browser's window until it is dropped by Cancel, as the real one does. */
const waitsUntilDropped = (_r: unknown, _b: unknown, _c: unknown, how: { signal?: AbortSignal }) =>
    new Promise((resolve) =>
        how.signal?.addEventListener('abort', () =>
            resolve({ ok: false, status: 0, data: null, stopped: 'cancelled' }),
        ),
    );

afterEach(() => {
    vi.mocked(useAPasskey).mockReset();
    vi.mocked(makeAPasskey).mockReset();
    visit.mockReset();
});

describe('SecondFactor (the connected page): the passkey as a second step', () => {
    it('using one waits with a plain Cancel, says nothing red when it is pressed, and a second try works', async () => {
        vi.mocked(useAPasskey).mockImplementationOnce(waitsUntilDropped as never);
        mount(secondFactorFixture);
        await userEvent.click(screen.getByRole('button', { name: 'Use passkey' }));
        expect(await screen.findByTestId('passkey-waiting')).toBeTruthy();
        await userEvent.click(screen.getByTestId('passkey-cancel'));
        await vi.waitFor(() => expect(screen.queryByTestId('passkey-waiting')).toBeNull());
        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.getByRole('button', { name: 'Use passkey' })).toBeTruthy();

        vi.mocked(useAPasskey).mockResolvedValueOnce({ ok: true, status: 200, data: { to: '/app' } });
        await userEvent.click(screen.getByRole('button', { name: 'Use passkey' }));
        await vi.waitFor(() => expect(visit).toHaveBeenCalledWith('/app'));
    });

    it('using one says it did not work when the browser refused or the time ran out', async () => {
        vi.mocked(useAPasskey).mockResolvedValueOnce({ ok: false, status: 0, data: null, stopped: 'timed_out' });
        mount(secondFactorFixture);
        await userEvent.click(screen.getByRole('button', { name: 'Use passkey' }));
        expect((await screen.findByText(/did not work/)).textContent).toContain('did not work');
    });

    it('making one waits with a plain Cancel too, and a second try works', async () => {
        vi.mocked(makeAPasskey).mockImplementationOnce(waitsUntilDropped as never);
        mount(secondFactorSetupFixture);
        await userEvent.type(await screen.findByLabelText(/Name this passkey/), 'Phone');
        await userEvent.click(screen.getByRole('button', { name: 'Create passkey' }));
        expect(await screen.findByTestId('passkey-waiting')).toBeTruthy();
        await userEvent.click(screen.getByTestId('passkey-cancel'));
        await vi.waitFor(() => expect(screen.queryByTestId('passkey-waiting')).toBeNull());
        expect(screen.queryByRole('alert')).toBeNull();

        vi.mocked(makeAPasskey).mockResolvedValueOnce({ ok: true, status: 200, data: { to: '/app' } });
        await userEvent.click(screen.getByRole('button', { name: 'Create passkey' }));
        await vi.waitFor(() => expect(visit).toHaveBeenCalledWith('/app'));
    });
});
