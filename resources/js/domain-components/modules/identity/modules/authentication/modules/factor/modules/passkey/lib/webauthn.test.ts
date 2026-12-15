import { describe, expect, it } from 'vitest';
import {
    assertionBody,
    base64UrlToBytes,
    bytesToBase64Url,
    creationOptions,
    registrationBody,
    requestOptions,
} from './webauthn';

const bytes = (...values: number[]) => new Uint8Array(values);

describe('webauthn helpers', () => {
    it('round-trips bytes through base64url without padding', () => {
        for (const sample of [bytes(), bytes(1), bytes(1, 2), bytes(255, 254, 253), bytes(0, 250, 251, 252, 253)]) {
            const text = bytesToBase64Url(sample);
            expect(text).not.toMatch(/[+/=]/);
            expect(Array.from(base64UrlToBytes(text))).toEqual(Array.from(sample));
        }
    });

    it('matches the known encoding', () => {
        expect(bytesToBase64Url(new TextEncoder().encode('Man'))).toBe('TWFu');
        expect(bytesToBase64Url(bytes(251, 255))).toBe('-_8');
        expect(Array.from(base64UrlToBytes('-_8='))).toEqual([251, 255]);
    });

    it('refuses text that is not base64url', () => {
        expect(() => base64UrlToBytes('a+b')).toThrow();
    });

    it('decodes the binary values of registration options', () => {
        const out = creationOptions({
            publicKey: { challenge: 'AQI', user: { id: 'Aw' }, excludeCredentials: [{ id: 'BA', type: 'public-key' }] },
        });
        const key = out.publicKey as {
            challenge: Uint8Array;
            user: { id: Uint8Array };
            excludeCredentials: { id: Uint8Array }[];
        };
        expect(Array.from(key.challenge)).toEqual([1, 2]);
        expect(Array.from(key.user.id)).toEqual([3]);
        expect(Array.from(key.excludeCredentials[0]!.id)).toEqual([4]);
    });

    it('decodes the binary values of sign-in options, with or without allowed credentials', () => {
        const out = requestOptions({ publicKey: { challenge: 'AQI', allowCredentials: [{ id: 'BA' }] } });
        const key = out.publicKey as { challenge: Uint8Array; allowCredentials: { id: Uint8Array }[] };
        expect(Array.from(key.allowCredentials[0]!.id)).toEqual([4]);
        const bare = requestOptions({ publicKey: { challenge: 'AQI' } }).publicKey as { allowCredentials: unknown[] };
        expect(bare.allowCredentials).toEqual([]);
    });

    it('encodes what the server wants back', () => {
        expect(
            registrationBody({
                id: 'x',
                response: { clientDataJSON: bytes(1, 2).buffer, attestationObject: bytes(3).buffer },
            }),
        ).toEqual({ id: 'x', response: { clientDataJSON: 'AQI', attestationObject: 'Aw' } });
        const assertion = assertionBody({
            id: 'x',
            response: {
                clientDataJSON: bytes(1).buffer,
                authenticatorData: bytes(2).buffer,
                signature: bytes(3).buffer,
                userHandle: null,
            },
        });
        expect(assertion.response.userHandle).toBeNull();
        expect(assertion.response.signature).toBe('Aw');
    });
});
