import { ref } from 'vue';
import {
    assertionBody,
    creationOptions,
    registrationBody,
    requestOptions,
} from '@/domain-components/modules/identity/modules/authentication/modules/factor/modules/passkey/lib/webauthn';

/** The answer of a JSON request: whether it worked, and what came back when it did. */
export type JsonAnswer<T> = {
    ok: boolean;
    status: number;
    data: T | null;
    /** Why the browser's window gave nothing: the person refused or closed it, pressed Cancel, or the time the options state ran out. A cancel is not an error. */
    stopped?: PasskeyStopped;
};

export type PasskeyStopped = 'refused' | 'cancelled' | 'timed_out';

/** How long to wait for the browser's window when the options state no time: the options do state it, so this is only for a server that does not. */
const FALLBACK_WAIT_MS = 120_000;

/** What the person did to a request they asked for: it was refused or the window closed, they pressed Cancel, or the time ran out. */
type Asked<C> = { credential: C | null } | { stopped: PasskeyStopped };

/**
 * Asks the browser for a credential and always comes back. Some browsers and password managers never answer when their window is closed, so a refusal caught is
 * not enough: the wait ends when `signal` aborts (the person pressed Cancel) and when `limitMs` has passed (the time the options state), and the browser's own
 * request is dropped then.
 */
export function askTheBrowser<C>(
    ask: (signal: AbortSignal) => Promise<C | null>,
    limitMs: number,
    signal?: AbortSignal,
): Promise<Asked<C>> {
    return new Promise((resolve) => {
        const own = new AbortController();
        let timer: ReturnType<typeof setTimeout> | undefined;
        const end = (answer: Asked<C>) => {
            clearTimeout(timer);
            signal?.removeEventListener('abort', cancelled);
            if (!own.signal.aborted) own.abort();
            resolve(answer);
        };
        const cancelled = () => end({ stopped: 'cancelled' });
        if (signal?.aborted) return end({ stopped: 'cancelled' });
        signal?.addEventListener('abort', cancelled);
        timer = setTimeout(() => end({ stopped: 'timed_out' }), limitMs);
        let asked: Promise<C | null>;
        try {
            asked = ask(own.signal);
        } catch {
            return end({ stopped: 'refused' });
        }
        asked.then(
            (credential) => end({ credential }),
            () => end({ stopped: 'refused' }),
        );
    });
}

const waitOf = (publicKey: Record<string, unknown>): number =>
    typeof publicKey.timeout === 'number' && publicKey.timeout > 0 ? publicKey.timeout : FALLBACK_WAIT_MS;

/**
 * What a page needs to show a passkey request that is waiting for the browser's window: whether it is waiting, a plain Cancel, and `run`, which gives the
 * request the signal that Cancel drops. One place for the three uses (sign in, make one, the second step).
 */
export function useWaitingForAPasskey() {
    const waiting = ref(false);
    let controller: AbortController | null = null;
    return {
        waiting,
        cancel: () => controller?.abort(),
        async run<T>(request: (how: { signal: AbortSignal }) => Promise<JsonAnswer<T>>): Promise<JsonAnswer<T>> {
            controller?.abort();
            const own = new AbortController();
            controller = own;
            waiting.value = true;
            try {
                return await request({ signal: own.signal });
            } finally {
                if (controller === own) {
                    controller = null;
                    waiting.value = false;
                }
            }
        },
    };
}

function csrfToken(): string {
    const cookie = document.cookie.split('; ').find((entry) => entry.startsWith('XSRF-TOKEN='));
    return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : '';
}

/** A JSON request the way the Inertia client sends its own: same origin, with the CSRF token the server put in the cookie. */
export async function postJson<T>(url: string, body: unknown = {}): Promise<JsonAnswer<T>> {
    const response = await fetch(url, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-XSRF-TOKEN': csrfToken(),
            'X-CSRF-TOKEN': csrfToken(),
        },
        body: JSON.stringify(body),
    });
    const data = response.ok ? ((await response.json().catch(() => null)) as T | null) : null;
    return { ok: response.ok, status: response.status, data };
}

type Routes = { optionsUrl: string; completeUrl: string };

/** The ceremony for using a passkey: options from the server, the browser asks the person, the answer goes back. */
export async function useAPasskey<T>(
    routes: Routes,
    optionsBody: unknown,
    completeBody: (assertion: ReturnType<typeof assertionBody>) => unknown,
    /** `conditional`: offered inside a field by the browser, asked for nothing; `signal` drops the request (the person pressed a button instead). */
    how: { conditional?: boolean; signal?: AbortSignal } = {},
): Promise<JsonAnswer<T>> {
    const options = await postJson<Parameters<typeof requestOptions>[0]>(routes.optionsUrl, optionsBody);
    if (!options.ok || !options.data) return { ok: false, status: options.status, data: null };
    if (how.signal?.aborted) return { ok: false, status: 0, data: null, stopped: 'cancelled' };
    const wanted = requestOptions(options.data);
    const asked = await askTheBrowser(
        (signal) =>
            navigator.credentials.get({
                publicKey: wanted.publicKey as unknown as PublicKeyCredentialRequestOptions,
                ...(how.conditional ? { mediation: 'conditional' as CredentialMediationRequirement } : {}),
                signal,
            }) as Promise<PublicKeyCredential | null>,
        waitOf(wanted.publicKey),
        how.signal,
    );
    if ('stopped' in asked) return { ok: false, status: 0, data: null, stopped: asked.stopped };
    const credential = asked.credential;
    if (!credential) return { ok: false, status: 0, data: null, stopped: 'refused' };
    const response = credential.response as AuthenticatorAssertionResponse;
    return postJson<T>(
        routes.completeUrl,
        completeBody(
            assertionBody({
                id: credential.id,
                response: {
                    clientDataJSON: response.clientDataJSON,
                    authenticatorData: response.authenticatorData,
                    signature: response.signature,
                    userHandle: response.userHandle,
                },
            }),
        ),
    );
}

/** The ceremony for making a passkey. */
export async function makeAPasskey<T>(
    routes: Routes,
    optionsBody: unknown,
    completeBody: (registration: ReturnType<typeof registrationBody>) => unknown,
    /** `signal` drops the request (the person pressed Cancel). */
    how: { signal?: AbortSignal } = {},
): Promise<JsonAnswer<T>> {
    const options = await postJson<Parameters<typeof creationOptions>[0]>(routes.optionsUrl, optionsBody);
    if (!options.ok || !options.data) return { ok: false, status: options.status, data: null };
    if (how.signal?.aborted) return { ok: false, status: 0, data: null, stopped: 'cancelled' };
    const wanted = creationOptions(options.data);
    const asked = await askTheBrowser(
        (signal) =>
            navigator.credentials.create({
                publicKey: wanted.publicKey as unknown as PublicKeyCredentialCreationOptions,
                signal,
            }) as Promise<PublicKeyCredential | null>,
        waitOf(wanted.publicKey),
        how.signal,
    );
    if ('stopped' in asked) return { ok: false, status: 0, data: null, stopped: asked.stopped };
    const credential = asked.credential;
    if (!credential) return { ok: false, status: 0, data: null, stopped: 'refused' };
    const response = credential.response as AuthenticatorAttestationResponse;
    return postJson<T>(
        routes.completeUrl,
        completeBody(
            registrationBody({
                id: credential.id,
                response: { clientDataJSON: response.clientDataJSON, attestationObject: response.attestationObject },
            }),
        ),
    );
}
