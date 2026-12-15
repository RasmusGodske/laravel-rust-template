/** Pure helpers for the passkey ceremony: the server speaks base64url, the browser wants bytes. No browser API is touched here. */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Bytes to base64url, no padding. */
export function bytesToBase64Url(bytes: Uint8Array): string {
    let out = '';
    for (let i = 0; i < bytes.length; i += 3) {
        const a = bytes[i]!;
        const b = bytes[i + 1];
        const c = bytes[i + 2];
        out += ALPHABET[a >> 2];
        out += ALPHABET[((a & 3) << 4) | ((b ?? 0) >> 4)];
        if (b !== undefined) out += ALPHABET[((b & 15) << 2) | ((c ?? 0) >> 6)];
        if (c !== undefined) out += ALPHABET[c & 63];
    }
    return out;
}

/** Base64url (padding allowed) to bytes. Throws on a character that is not base64url. */
export function base64UrlToBytes(text: string): Uint8Array {
    const clean = text.replace(/=+$/, '');
    const bytes: number[] = [];
    let buffer = 0;
    let bits = 0;
    for (const char of clean) {
        const value = ALPHABET.indexOf(char);
        if (value < 0) throw new Error('Not base64url.');
        buffer = (buffer << 6) | value;
        bits += 6;
        if (bits >= 8) {
            bits -= 8;
            bytes.push((buffer >> bits) & 255);
        }
    }
    return new Uint8Array(bytes);
}

type Descriptor = { id: string; type?: string; transports?: string[] };

/** The server's registration options, with every binary value turned into bytes for `navigator.credentials.create`. */
export function creationOptions(options: {
    publicKey: Record<string, unknown> & { challenge: string; user: { id: string }; excludeCredentials?: Descriptor[] };
}): { publicKey: Record<string, unknown> } {
    const { publicKey } = options;
    return {
        publicKey: {
            ...publicKey,
            challenge: base64UrlToBytes(publicKey.challenge),
            user: { ...publicKey.user, id: base64UrlToBytes(publicKey.user.id) },
            excludeCredentials: (publicKey.excludeCredentials ?? []).map((item) => ({
                ...item,
                id: base64UrlToBytes(item.id),
            })),
        },
    };
}

/** The server's sign-in options, with every binary value turned into bytes for `navigator.credentials.get`. */
export function requestOptions(options: {
    publicKey: Record<string, unknown> & { challenge: string; allowCredentials?: Descriptor[] };
}): { publicKey: Record<string, unknown> } {
    const { publicKey } = options;
    return {
        publicKey: {
            ...publicKey,
            challenge: base64UrlToBytes(publicKey.challenge),
            allowCredentials: (publicKey.allowCredentials ?? []).map((item) => ({
                ...item,
                id: base64UrlToBytes(item.id),
            })),
        },
    };
}

/** What the server wants back after making a passkey. */
export function registrationBody(credential: {
    id: string;
    response: { clientDataJSON: ArrayBuffer; attestationObject: ArrayBuffer };
}): { id: string; response: { clientDataJSON: string; attestationObject: string } } {
    return {
        id: credential.id,
        response: {
            clientDataJSON: bytesToBase64Url(new Uint8Array(credential.response.clientDataJSON)),
            attestationObject: bytesToBase64Url(new Uint8Array(credential.response.attestationObject)),
        },
    };
}

/** What the server wants back after using a passkey. */
export function assertionBody(credential: {
    id: string;
    response: {
        clientDataJSON: ArrayBuffer;
        authenticatorData: ArrayBuffer;
        signature: ArrayBuffer;
        userHandle: ArrayBuffer | null;
    };
}): {
    id: string;
    response: {
        clientDataJSON: string;
        authenticatorData: string;
        signature: string;
        userHandle: string | null;
    };
} {
    const { response } = credential;
    return {
        id: credential.id,
        response: {
            clientDataJSON: bytesToBase64Url(new Uint8Array(response.clientDataJSON)),
            authenticatorData: bytesToBase64Url(new Uint8Array(response.authenticatorData)),
            signature: bytesToBase64Url(new Uint8Array(response.signature)),
            userHandle: response.userHandle ? bytesToBase64Url(new Uint8Array(response.userHandle)) : null,
        },
    };
}
