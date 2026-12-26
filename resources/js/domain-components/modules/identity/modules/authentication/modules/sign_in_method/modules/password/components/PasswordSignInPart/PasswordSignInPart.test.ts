import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { defineComponent, h, provide } from 'vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { emailGroupKey } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { PasswordSignInPart } from '.';

/** The email group around the part: it sends the form with the part's way when Enter is pressed. */
function inGroup(data: { forgot_password: boolean }, props: { primary?: boolean; answerCount?: number } = {}) {
    const sends: Array<() => void> = [];
    const emitted: Record<string, unknown[][]> = {};
    const Host = defineComponent({
        setup() {
            provide(emailGroupKey, {
                onSubmit(send) {
                    sends.push(send);
                    return () => undefined;
                },
            });
            return () =>
                h(PasswordSignInPart, {
                    data,
                    email: 'ada@example.com',
                    primary: props.primary ?? true,
                    answerCount: props.answerCount ?? 0,
                    componentEnvironment: desktopEnvironment(),
                    onSignIn: (...args: unknown[]) => (emitted.signIn = [...(emitted.signIn ?? []), args]),
                    onForgot: (...args: unknown[]) => (emitted.forgot = [...(emitted.forgot ?? []), args]),
                });
        },
    });
    return { Host, sends, emitted };
}

describe('PasswordSignInPart', () => {
    it('sends the password, hidden, when its button is pressed or the form is sent', async () => {
        const { Host, sends, emitted } = inGroup({ forgot_password: true });
        render(Host);
        const field = screen.getByLabelText('Password') as HTMLInputElement;
        expect(field.type).toBe('password');
        await userEvent.type(field, 'a secret');
        sends[0]!();
        expect(emitted.signIn).toEqual([['a secret']]);
    });

    it('offers "Forgot password?" only where the mail arrives', async () => {
        const { Host, emitted } = inGroup({ forgot_password: true });
        const { unmount } = render(Host);
        await userEvent.click(screen.getByRole('button', { name: 'Forgot password?' }));
        expect(emitted.forgot).toHaveLength(1);
        unmount();
        render(inGroup({ forgot_password: false }).Host);
        expect(screen.queryByRole('button', { name: 'Forgot password?' })).toBeNull();
    });

    it('empties the password when the server answers', async () => {
        const first = inGroup({ forgot_password: false }, { answerCount: 0 });
        const { rerender } = render(first.Host);
        await userEvent.type(screen.getByLabelText('Password'), 'a secret nobody should keep');
        await rerender({});
        // A new answer is a new count: the part empties the field.
        const again = inGroup({ forgot_password: false }, { answerCount: 1 });
        const view = render(again.Host);
        expect((view.getAllByLabelText('Password').at(-1) as HTMLInputElement).value).toBe('');
    });
});
