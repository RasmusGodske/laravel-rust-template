// What the page does with a phone's key and push token, in one place: the calls to the server and to the native shell. The server
// holds only hashes; the key lives in the phone's secure storage, behind Face ID or a fingerprint.
import {
    issueKey,
    registerPushToken,
    signInWithKey,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/device_key/generated/actions/handlers/web';
import type { DeviceKeyRow } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/device_key/generated/pages';
import type { NativeShell } from '@/connected-components/modules/web_shell/modules/mobile/components/appShell';

/** What the page remembers between visits: which phone record is this one, and whether it signs in with a glance. */
const DEVICE_ID = 'appShell.deviceId';
const BIOMETRIC = 'appShell.biometric';

export type BiometricChoice = 'on' | 'declined' | null;

export function biometricChoice(): BiometricChoice {
    const value = window.localStorage.getItem(BIOMETRIC);
    return value === 'on' || value === 'declined' ? value : null;
}

export function rememberBiometricChoice(choice: Exclude<BiometricChoice, null>): void {
    window.localStorage.setItem(BIOMETRIC, choice);
}

/** The server's answer to a key being issued or used: the next key, and the phone record. */
function issued(body: unknown): { key: string; device: DeviceKeyRow; next: string | null } | null {
    if (typeof body !== 'object' || body === null) return null;
    const { key, device, next } = body as { key?: unknown; device?: unknown; next?: unknown };
    if (typeof key !== 'string' || typeof device !== 'object' || device === null) return null;
    return { key, device: device as DeviceKeyRow, next: typeof next === 'string' ? next : null };
}

/** The CSRF token Laravel keeps in a cookie, for the browsers that do not send where a request came from. */
function csrfHeaders(): Record<string, string> {
    const cookie = document.cookie.split('; ').find((entry) => entry.startsWith('XSRF-TOKEN='));
    return cookie ? { 'X-XSRF-TOKEN': decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) } : {};
}

async function send(route: { url: string; method: string }, body: object, method?: string) {
    return fetch(route.url, {
        method: (method ?? route.method).toUpperCase(),
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...csrfHeaders() },
        body: JSON.stringify(body),
    });
}

/** Gives the phone's record a key (a new record the first time) and returns the record's id and the key. */
async function issue(shell: NativeShell): Promise<{ id: string; key: string } | null> {
    const info = await shell.getInfo();
    const response = await send(issueKey(), {
        label: info.platform === 'ios' ? 'iPhone' : 'Android phone',
        platform: info.platform,
        device_id: window.localStorage.getItem(DEVICE_ID),
    });
    if (!response.ok) return null;
    const answer = issued(await response.json());
    if (!answer) return null;
    window.localStorage.setItem(DEVICE_ID, answer.device.id);
    return { id: answer.device.id, key: answer.key };
}

/** Turns on signing in with a glance: the phone keeps a key behind biometrics. False when anything on the way fails. */
export async function enableBiometricSignIn(shell: NativeShell): Promise<boolean> {
    const made = await issue(shell);
    if (!made) return false;
    await shell.saveSignInKey({ key: made.key });
    rememberBiometricChoice('on');
    return true;
}

export type BiometricSignInResult = 'signed-in' | 'cancelled' | 'refused';

/**
 * Signs in with a glance: reads the key (the phone asks for Face ID or a fingerprint), the server starts a session and answers with the
 * next key, which replaces the one read. A key the server refuses is dropped, so the person signs in the normal way.
 */
export async function signInWithBiometrics(shell: NativeShell): Promise<BiometricSignInResult> {
    const { key } = await shell.readSignInKey();
    if (!key) return 'cancelled';
    const response = await send(signInWithKey(), { key });
    const answer = response.ok ? issued(await response.json()) : null;
    if (!answer) {
        await shell.clearSignInKey();
        window.localStorage.removeItem(BIOMETRIC);
        return 'refused';
    }
    await shell.saveSignInKey({ key: answer.key });
    window.localStorage.setItem(DEVICE_ID, answer.device.id);
    // The project asks for a second factor: finish it on its page.
    if (answer.next) window.location.assign(answer.next);
    return 'signed-in';
}

/**
 * Tells the server this phone's push token. The phone's record is made first if it has none (without a key kept, so a person who
 * declined biometrics still gets notifications). False when pushes are not set up on the phone or the person said no.
 */
export async function registerPush(shell: NativeShell): Promise<boolean> {
    const info = await shell.getInfo();
    if (!info.pushConfigured) return false;
    if (!(await shell.requestPushPermission()).granted) return false;
    const { token } = await shell.getPushToken();
    if (!token) return false;
    let id = window.localStorage.getItem(DEVICE_ID);
    if (!id) id = (await issue(shell))?.id ?? null;
    if (!id) return false;
    const response = await send(registerPushToken(id), { token });
    if (response.status === 404) {
        // The record is gone (signed out from the phones page): make a new one next time.
        window.localStorage.removeItem(DEVICE_ID);
        return false;
    }
    return response.ok;
}
