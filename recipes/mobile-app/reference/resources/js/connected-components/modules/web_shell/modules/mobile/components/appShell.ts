// The page's side of the bridge to the native shell: the Capacitor plugin `AppShell`, which the shell registers and a browser does not
// have. Everything the page asks of the phone goes through here, so a browser (and a test) can stand in with the fake below.

/** What the shell says about itself and the phone. */
export interface NativeShellInfo {
    version: string;
    platform: 'android' | 'ios';
    biometricAvailable: boolean;
    pushConfigured: boolean;
}

export interface NativePushMessage {
    title: string;
    body: string;
    url: string | null;
    data: Record<string, string>;
}

type Listener = { remove: () => Promise<void> };

/** The plugin's whole surface. The names are the contract with the native code (`recipes/mobile-app/reference/mobile`). */
export interface NativeShell {
    getInfo: () => Promise<NativeShellInfo>;
    /** Keeps the key in the Keystore or Keychain, readable only after Face ID or a fingerprint. */
    saveSignInKey: (options: { key: string }) => Promise<void>;
    /** Asks for Face ID or a fingerprint, then gives the key; none when there is no key or the person cancelled. */
    readSignInKey: () => Promise<{ key: string | null }>;
    clearSignInKey: () => Promise<void>;
    requestPushPermission: () => Promise<{ granted: boolean }>;
    getPushToken: () => Promise<{ token: string | null }>;
    addListener: {
        (event: 'pushOpened', listener: (message: { url: string }) => void): Promise<Listener>;
        (event: 'pushReceived', listener: (message: NativePushMessage) => void): Promise<Listener>;
    };
}

interface CapacitorWindow {
    Capacitor?: { Plugins?: { AppShell?: NativeShell } };
}

/** The native shell, or none in a browser. */
export function nativeShell(): NativeShell | null {
    return (window as unknown as CapacitorWindow).Capacitor?.Plugins?.AppShell ?? null;
}

/** Only a path on the app's own site is ever opened from a push or a link: never another address. */
export function ownPath(url: string | null | undefined): string | null {
    if (!url || !url.startsWith('/') || url.startsWith('//') || url.includes('\\')) return null;
    return url;
}

export interface FakeNativeShell extends NativeShell {
    /** What is "in secure storage" now. */
    storedKey: () => string | null;
    /** Pretends a push was tapped or arrived. */
    tapPush: (url: string) => void;
    receivePush: (message: NativePushMessage) => void;
}

export interface FakeNativeShellOptions {
    platform?: 'android' | 'ios';
    biometricAvailable?: boolean;
    pushConfigured?: boolean;
    /** What the person does at the Face ID prompt. */
    unlock?: boolean;
    pushToken?: string | null;
    pushGranted?: boolean;
}

/** A shell that lives in memory, for tests and for looking at the pages in a browser. */
export function fakeNativeShell(options: FakeNativeShellOptions = {}): FakeNativeShell {
    const settings: Required<FakeNativeShellOptions> = {
        platform: 'android',
        biometricAvailable: true,
        pushConfigured: true,
        unlock: true,
        pushGranted: true,
        pushToken: 'fake-push-token',
        ...options,
    };
    let key: string | null = null;
    const listeners = {
        pushOpened: new Set<(message: { url: string }) => void>(),
        pushReceived: new Set<(message: NativePushMessage) => void>(),
    };
    const addListener = ((event: 'pushOpened' | 'pushReceived', listener: never) => {
        const set = listeners[event] as Set<unknown>;
        set.add(listener);
        return Promise.resolve({ remove: () => Promise.resolve(void set.delete(listener)) });
    }) as NativeShell['addListener'];
    return {
        getInfo: () =>
            Promise.resolve({
                version: '0.0.0-fake',
                platform: settings.platform,
                biometricAvailable: settings.biometricAvailable,
                pushConfigured: settings.pushConfigured,
            }),
        saveSignInKey: (saved) => Promise.resolve(void (key = saved.key)),
        readSignInKey: () => Promise.resolve({ key: settings.unlock ? key : null }),
        clearSignInKey: () => Promise.resolve(void (key = null)),
        requestPushPermission: () => Promise.resolve({ granted: settings.pushGranted }),
        getPushToken: () => Promise.resolve({ token: settings.pushGranted ? settings.pushToken : null }),
        addListener,
        storedKey: () => key,
        tapPush: (url) => listeners.pushOpened.forEach((listener) => listener({ url })),
        receivePush: (message) => listeners.pushReceived.forEach((listener) => listener(message)),
    };
}

/** Makes the browser look like it runs inside the shell. `window.Capacitor.Plugins.AppShell` is then the fake. */
export function installFakeNativeShell(options: FakeNativeShellOptions = {}): FakeNativeShell {
    const shell = fakeNativeShell(options);
    const target = window as unknown as CapacitorWindow;
    target.Capacitor = { ...target.Capacitor, Plugins: { ...target.Capacitor?.Plugins, AppShell: shell } };
    return shell;
}
