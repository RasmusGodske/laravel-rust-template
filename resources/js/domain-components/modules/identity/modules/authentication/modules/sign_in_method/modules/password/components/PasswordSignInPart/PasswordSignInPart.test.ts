import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { defineComponent, h, provide } from 'vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { beforeEach, describe, expect, it } from 'vitest';
import { emailGroupKey } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { PasswordSignInPart } from '.';

let sends: Array<() => void> = [];
let emitted: Record<string, unknown[][]> = {};

/** The email group around the part: it keeps what the part says the form does when it is sent. */
const Host = defineComponent({
    props: {
        forgotPassword: { type: Boolean, default: false },
        answerCount: { type: Number, default: 0 },
    },
    setup(props) {
        provide(emailGroupKey, {
            onSubmit(send) {
                sends.push(send);
                return () => undefined;
            },
        });
        return () =>
            h(PasswordSignInPart, {
                data: { forgot_password: props.forgotPassword },
                email: 'ada@example.com',
                primary: true,
                answerCount: props.answerCount,
                componentEnvironment: desktopEnvironment(),
                onSignIn: (...args: unknown[]) => (emitted.signIn = [...(emitted.signIn ?? []), args]),
                onForgot: (...args: unknown[]) => (emitted.forgot = [...(emitted.forgot ?? []), args]),
            });
    },
});

describe('PasswordSignInPart', () => {
    beforeEach(() => {
        sends = [];
        emitted = {};
    });

    it('sends the password, hidden, when the form is sent', async () => {
        render(Host);
        const field = screen.getByLabelText('Password') as HTMLInputElement;
        expect(field.type).toBe('password');
        await userEvent.type(field, 'a secret');
        sends[0]!();
        expect(emitted.signIn).toEqual([['a secret']]);
    });

    it('offers "Forgot password?" only where the mail arrives', async () => {
        const { unmount } = render(Host, { props: { forgotPassword: true } });
        await userEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));
        expect(emitted.forgot).toHaveLength(1);
        unmount();
        render(Host, { props: { forgotPassword: false } });
        expect(screen.queryByRole('button', { name: 'Forgot password?' })).toBeNull();
    });

    it('empties the password when the server answers, so a failed sign-in keeps nothing secret', async () => {
        const { rerender } = render(Host, { props: { answerCount: 0 } });
        await userEvent.type(screen.getByLabelText('Password'), 'a secret nobody should keep');
        expect((screen.getByLabelText('Password') as HTMLInputElement).value).toBe('a secret nobody should keep');
        await rerender({ answerCount: 1 });
        expect((screen.getByLabelText('Password') as HTMLInputElement).value).toBe('');
    });
});
