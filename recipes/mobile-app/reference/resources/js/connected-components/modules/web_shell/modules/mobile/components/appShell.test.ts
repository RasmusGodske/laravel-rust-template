import { afterEach, describe, expect, it } from 'vitest';
import { fakeNativeShell, installFakeNativeShell, nativeShell, ownPath } from './appShell';

afterEach(() => {
    delete (window as unknown as { Capacitor?: unknown }).Capacitor;
});

describe('the bridge to the native shell', () => {
    it('is none in a browser and the plugin once a shell is installed', () => {
        expect(nativeShell()).toBeNull();
        const fake = installFakeNativeShell();
        expect(nativeShell()).toBe(fake);
    });

    it('keeps a key only until it is cleared, and gives none when the person cancels', async () => {
        const shell = fakeNativeShell();
        await shell.saveSignInKey({ key: 'dk_1' });
        expect(await shell.readSignInKey()).toEqual({ key: 'dk_1' });
        await shell.clearSignInKey();
        expect(await shell.readSignInKey()).toEqual({ key: null });

        const cancelled = fakeNativeShell({ unlock: false });
        await cancelled.saveSignInKey({ key: 'dk_2' });
        expect(await cancelled.readSignInKey()).toEqual({ key: null });
    });

    it('tells a listener when a push is tapped, until it is removed', async () => {
        const shell = fakeNativeShell();
        const seen: string[] = [];
        const listener = await shell.addListener('pushOpened', ({ url }) => seen.push(url));
        shell.tapPush('/mobile/app/cars');
        await listener.remove();
        shell.tapPush('/mobile/app/other');
        expect(seen).toEqual(['/mobile/app/cars']);
    });

    it('opens only a path on the app, never another address', () => {
        expect(ownPath('/mobile/app/cars')).toBe('/mobile/app/cars');
        expect(ownPath('https://example.com/phish')).toBeNull();
        expect(ownPath('//example.com/phish')).toBeNull();
        expect(ownPath('/\\example.com')).toBeNull();
        expect(ownPath(null)).toBeNull();
    });
});
