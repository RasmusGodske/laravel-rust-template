import {
    assertionBody,
    creationOptions,
    registrationBody,
    requestOptions,
} from '@/domain-components/modules/identity/modules/authentication/modules/factor/modules/passkey/lib/webauthn';

/** The answer of a JSON request: whether it worked, and what came back when it did. */
export type JsonAnswer<T> = { ok: boolean; status: number; data: T | null };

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
): Promise<JsonAnswer<T>> {
    const options = await postJson<Parameters<typeof requestOptions>[0]>(routes.optionsUrl, optionsBody);
    if (!options.ok || !options.data) return { ok: false, status: options.status, data: null };
    const wanted = requestOptions(options.data);
    const credential = (await navigator.credentials.get({
        publicKey: wanted.publicKey as unknown as PublicKeyCredentialRequestOptions,
    })) as PublicKeyCredential | null;
    if (!credential) return { ok: false, status: 0, data: null };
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
): Promise<JsonAnswer<T>> {
    const options = await postJson<Parameters<typeof creationOptions>[0]>(routes.optionsUrl, optionsBody);
    if (!options.ok || !options.data) return { ok: false, status: options.status, data: null };
    const wanted = creationOptions(options.data);
    const credential = (await navigator.credentials.create({
        publicKey: wanted.publicKey as unknown as PublicKeyCredentialCreationOptions,
    })) as PublicKeyCredential | null;
    if (!credential) return { ok: false, status: 0, data: null };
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
