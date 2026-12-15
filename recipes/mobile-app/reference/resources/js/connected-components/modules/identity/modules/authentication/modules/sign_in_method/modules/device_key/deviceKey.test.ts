import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeNativeShell } from '@/connected-components/modules/web_shell/modules/mobile/components/appShell';
import { enableBiometricSignIn, signInWithBiometrics } from './deviceKey';

const device = {
    id: 'd1',
    label: 'Android phone',
    platform: 'android',
    expires_at: 'x',
    revoked: false,
    last_used_at: null,
    push_registered: false,
};

beforeEach(() => window.localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('signing in with a glance', () => {
    it('keeps the key the server issued behind biometrics', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(() => Promise.resolve(new Response(JSON.stringify({ key: 'dk_1', device })))),
        );
        const shell = fakeNativeShell();
        expect(await enableBiometricSignIn(shell)).toBe(true);
        expect(shell.storedKey()).toBe('dk_1');
    });

    it('replaces the key with the next one the server answers with', async () => {
        const shell = fakeNativeShell();
        await shell.saveSignInKey({ key: 'dk_1' });
        const fetchMock = vi.fn((_url: string, _init?: RequestInit) =>
            Promise.resolve(new Response(JSON.stringify({ key: 'dk_2', device }))),
        );
        vi.stubGlobal('fetch', fetchMock);

        expect(await signInWithBiometrics(shell)).toBe('signed-in');
        expect(shell.storedKey()).toBe('dk_2');
        expect(JSON.parse(fetchMock.mock.calls[0]![1]!.body as string)).toEqual({ key: 'dk_1' });
    });

    it('sends nothing when the person cancels the prompt', async () => {
        const fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);
        const shell = fakeNativeShell({ unlock: false });
        await shell.saveSignInKey({ key: 'dk_1' });
        expect(await signInWithBiometrics(shell)).toBe('cancelled');
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('drops a key the server refuses, so the person signs in the normal way', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(() => Promise.resolve(new Response('{}', { status: 401 }))),
        );
        window.localStorage.setItem('appShell.biometric', 'on');
        const shell = fakeNativeShell();
        await shell.saveSignInKey({ key: 'dk_1' });
        expect(await signInWithBiometrics(shell)).toBe('refused');
        expect(shell.storedKey()).toBeNull();
        expect(window.localStorage.getItem('appShell.biometric')).toBeNull();
    });
});
