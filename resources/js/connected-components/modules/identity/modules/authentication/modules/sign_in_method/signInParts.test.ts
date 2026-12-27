import { describe, expect, it } from 'vitest';
import { defineSignInPart } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { collectSignInParts } from './signInParts';

const part = (key: string) => defineSignInPart({ key, component: {}, parse: (data) => data });

describe('collectSignInParts', () => {
    it('finds each method part by the key it says it has, whatever its folder is called', () => {
        const parts = collectSignInParts({
            './modules/one/signInPart.ts': { default: part('first') },
            './modules/two/signInPart.ts': { default: part('second') },
        });
        expect(Object.keys(parts).sort()).toEqual(['first', 'second']);
    });

    it('refuses two parts with one key at once, so that one never replaces the other silently', () => {
        expect(() =>
            collectSignInParts({
                './modules/one/signInPart.ts': { default: part('same') },
                './modules/two/signInPart.ts': { default: part('same') },
            }),
        ).toThrow(/same/);
    });
});
