import { onBeforeUnmount, ref, watch } from 'vue';
import type { Ref } from 'vue';
import {
    biometricChoice,
    enableBiometricSignIn,
    registerPush,
    rememberBiometricChoice,
} from '@/connected-components/modules/identity/modules/authentication/modules/sign_in_method/modules/device_key/deviceKey';
import { nativeShell, ownPath } from './appShell';
import type { NativePushMessage, NativeShell } from './appShell';

export interface ShellSetup {
    /** Whether to offer signing in with Face ID or a fingerprint next time. */
    offerBiometrics: Ref<boolean>;
    /** A push that arrived while the app was open, until it is opened or dismissed. */
    incoming: Ref<NativePushMessage | null>;
    acceptBiometrics: () => Promise<void>;
    declineBiometrics: () => void;
    openIncoming: () => void;
    dismissIncoming: () => void;
}

/**
 * What the app does for a person who is signed in, when it runs inside the native shell: registers the phone for pushes, opens the page a
 * tapped push is about, shows a push that arrives while the app is open, and offers signing in with a glance next time. In a browser
 * (no shell) it does nothing. It starts when `signedIn` turns true (the layout lives on from the sign-in page to the signed-in ones), and
 * `visit` goes to a path of this site.
 */
export function useShellSetup(
    signedIn: Ref<boolean>,
    visit: (path: string) => void,
    shell: NativeShell | null = nativeShell(),
): ShellSetup {
    const offerBiometrics = ref(false);
    const incoming = ref<NativePushMessage | null>(null);
    const removers: Array<() => Promise<void>> = [];

    let started = false;
    const start = async () => {
        if (!shell || started) return;
        started = true;
        const info = await shell.getInfo();
        offerBiometrics.value = info.biometricAvailable && biometricChoice() === null;
        await registerPush(shell);
        const opened = await shell.addListener('pushOpened', ({ url }) => {
            const path = ownPath(url);
            if (path) visit(path);
        });
        const received = await shell.addListener('pushReceived', (message) => {
            incoming.value = message;
        });
        removers.push(opened.remove, received.remove);
    };
    watch(signedIn, (value) => value && void start(), { immediate: true });
    onBeforeUnmount(() => removers.forEach((remove) => void remove()));

    return {
        offerBiometrics,
        incoming,
        async acceptBiometrics() {
            offerBiometrics.value = false;
            if (shell && !(await enableBiometricSignIn(shell))) offerBiometrics.value = true;
        },
        declineBiometrics() {
            rememberBiometricChoice('declined');
            offerBiometrics.value = false;
        },
        openIncoming() {
            const path = ownPath(incoming.value?.url);
            incoming.value = null;
            if (path) visit(path);
        },
        dismissIncoming() {
            incoming.value = null;
        },
    };
}
