import { render } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeNativeShell } from './appShell';
import { useShellSetup } from './useShellSetup';

const device = {
    id: 'd1',
    label: 'Android phone',
    platform: 'android',
    expires_at: 'x',
    revoked: false,
    last_used_at: null,
    push_registered: false,
};

function answer(body: unknown, status = 200) {
    return Promise.resolve(new Response(JSON.stringify(body), { status }));
}

/** Runs a composable inside a component, as the layout does. */
function host<T>(compose: () => T): T {
    let result!: T;
    render(
        defineComponent({
            setup() {
                result = compose();
                return () => h('div');
            },
        }),
    );
    return result;
}

async function mountSetup(shell = fakeNativeShell(), visit = vi.fn()) {
    const setup = host(() => useShellSetup(ref(true), visit, shell));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();
    return { setup, shell, visit };
}

beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal(
        'fetch',
        vi.fn((url: string) => answer(url.endsWith('/push') ? device : { key: 'dk_1', device })),
    );
});
afterEach(() => vi.unstubAllGlobals());

describe('useShellSetup', () => {
    it('does nothing in a browser', async () => {
        const setup = host(() => useShellSetup(ref(true), vi.fn(), null));
        await nextTick();
        expect(setup.offerBiometrics.value).toBe(false);
        expect(fetch).not.toHaveBeenCalled();
    });

    it('waits until somebody is signed in', async () => {
        const signedIn = ref(false);
        const shell = fakeNativeShell();
        host(() => useShellSetup(signedIn, vi.fn(), shell));
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(fetch).not.toHaveBeenCalled();
        signedIn.value = true;
        await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    });

    it('registers the phone for pushes and offers a glance to sign in next time', async () => {
        const { setup } = await mountSetup();
        expect(setup.offerBiometrics.value).toBe(true);
        const calls = vi.mocked(fetch).mock.calls.map(([url]) => url);
        expect(calls).toEqual(['/mobile/app/device-key', '/mobile/app/device-key/d1/push']);
    });

    it('keeps the key behind biometrics when the person accepts, and asks no more when they decline', async () => {
        const { setup, shell } = await mountSetup();
        await setup.acceptBiometrics();
        expect(shell.storedKey()).toBe('dk_1');
        expect(window.localStorage.getItem('appShell.biometric')).toBe('on');

        window.localStorage.clear();
        const second = await mountSetup();
        second.setup.declineBiometrics();
        expect(second.setup.offerBiometrics.value).toBe(false);
        const third = await mountSetup();
        expect(third.setup.offerBiometrics.value).toBe(false);
    });

    it('opens the page of a tapped push, on this site only, and shows a push that arrives while open', async () => {
        const { setup, shell, visit } = await mountSetup();
        shell.tapPush('/mobile/app/cars');
        shell.tapPush('https://example.com/phish');
        expect(visit.mock.calls).toEqual([['/mobile/app/cars']]);

        shell.receivePush({ title: 'Hello', body: 'A car', url: '/mobile/app/cars', data: {} });
        expect(setup.incoming.value?.title).toBe('Hello');
        setup.openIncoming();
        expect(visit).toHaveBeenLastCalledWith('/mobile/app/cars');
        expect(setup.incoming.value).toBeNull();
    });

    it('asks for no push when the phone has none set up', async () => {
        await mountSetup(fakeNativeShell({ pushConfigured: false }));
        expect(fetch).not.toHaveBeenCalled();
    });
});
