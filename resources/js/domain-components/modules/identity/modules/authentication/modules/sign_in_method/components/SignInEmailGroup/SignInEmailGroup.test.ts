import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { defineComponent, h, markRaw } from 'vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it, vi } from 'vitest';
import {
    defineSignInPart,
    useEmailGroupSubmit,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { SignInEmailGroup } from '.';

/** A part that holds no method: it takes the form's send the way every part does, and says it with a button of its own when it is the main one. */
function sendingPart(key: string, sent: (email: string) => void) {
    return defineSignInPart({
        key,
        parse: (data: unknown) => data,
        component: markRaw(
            defineComponent({
                props: { data: { type: null, default: null }, email: { type: String, default: '' }, primary: Boolean },
                setup: (props) => {
                    useEmailGroupSubmit(() => {
                        if (props.primary) sent(`${key}:${props.email}`);
                    });
                    return () => h('button', { type: props.primary ? 'submit' : 'button' }, key);
                },
            }),
        ),
    });
}

const way = (key: string) => ({ key, group: 'email' as const, order: 1, data: {}, fills_email_field: false });

const show = (sent: (email: string) => void) =>
    render(SignInEmailGroup, {
        props: {
            ways: [way('first'), way('second')],
            parts: { first: sendingPart('first', sent), second: sendingPart('second', sent) },
            answerCount: 0,
            componentEnvironment: desktopEnvironment(),
        },
    });

describe('SignInEmailGroup', () => {
    it('sends the typed address to the main way when the main button is pressed', async () => {
        const sent = vi.fn();
        show(sent);
        await userEvent.type(screen.getByLabelText(/Email/), 'ada@example.com');
        await userEvent.click(screen.getByRole('button', { name: 'first' }));
        expect(sent).toHaveBeenCalledExactlyOnceWith('first:ada@example.com');
    });

    it('does the same on Enter in the address field, and no other way sends', async () => {
        const sent = vi.fn();
        show(sent);
        await userEvent.type(screen.getByLabelText(/Email/), 'ada@example.com{Enter}');
        expect(sent).toHaveBeenCalledExactlyOnceWith('first:ada@example.com');
    });

    it('shows what the server refused at the address field', () => {
        render(SignInEmailGroup, {
            props: {
                ways: [],
                parts: {},
                answerCount: 0,
                errors: { email: 'That address is not valid.' },
                componentEnvironment: desktopEnvironment(),
            },
        });
        expect(screen.getByText('That address is not valid.')).toBeTruthy();
    });
});
