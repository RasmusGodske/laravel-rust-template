import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, provide } from 'vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import {
    emailGroupKey,
    signInPlaceKey,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import type { SignInPlace } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';

const visit = vi.fn();
const sends: Array<() => void> = [];
vi.mock('@inertiajs/vue3', () => ({ router: { visit: (...args: unknown[]) => visit(...args) } }));

import PasswordSignInPart from './PasswordSignInPart.vue';

/** The group around the part, in the place it stands in: the web's sign-in page or the phone's. */
const inPlace = (place: SignInPlace) =>
    defineComponent({
        setup() {
            provide(emailGroupKey, {
                onSubmit(send) {
                    sends.push(send);
                    return () => undefined;
                },
            });
            provide(signInPlaceKey, place);
            return () =>
                h(PasswordSignInPart, {
                    data: { forgot_password: false },
                    email: 'ada@example.com',
                    primary: true,
                    answerCount: 0,
                    componentEnvironment: desktopEnvironment(),
                });
        },
    });

afterEach(() => {
    visit.mockReset();
    sends.length = 0;
});

describe('PasswordSignInPart (the connected twin)', () => {
    it.each([
        ['web', '/auth/sign-in/password'],
        ['phone', '/mobile/auth/sign-in/password'],
    ] as const)('sends the password to the sign-in of the place it is in (%s)', async (place, path) => {
        render(inPlace(place));
        await userEvent.type(screen.getByLabelText('Password'), 'a secret');
        // The group sends the form when the person presses Enter or the main button: it asks the part what to do.
        sends[0]!();
        await vi.waitFor(() => expect(visit).toHaveBeenCalled());
        const [route, options] = visit.mock.calls[0] as [{ url: string }, { data: Record<string, string> }];
        expect(route.url).toBe(path);
        expect(options.data).toEqual({ email: 'ada@example.com', password: 'a secret' });
    });
});
