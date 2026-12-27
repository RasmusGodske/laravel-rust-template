import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { emailGroupKey } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { MagicLinkSignInPart } from '.';

const show = (primary: boolean) =>
    render(MagicLinkSignInPart, {
        props: {
            data: {},
            email: 'ada@example.com',
            primary,
            answerCount: 0,
            componentEnvironment: desktopEnvironment(),
        },
    });

describe('MagicLinkSignInPart', () => {
    it('is the main button when it is the first way of the email group, and asks for the link for the typed address', async () => {
        const { emitted } = show(true);
        const button = screen.getByRole('button', { name: 'Email me a sign-in link' });
        expect(button.getAttribute('type')).toBe('submit');
        expect(button.className).toContain('w-full');
        await userEvent.click(button);
        // As the main button it is the form's own submit: the group asks it through the form, so nothing is sent by the click itself.
        expect(emitted().request).toBeUndefined();
    });

    it('is a quiet link that says "instead" under a password, and asks for the link for the typed address', async () => {
        const { emitted } = show(false);
        const link = screen.getByRole('button', { name: 'Email me a sign-in link instead' });
        expect(link.getAttribute('type')).toBe('button');
        await userEvent.click(link);
        expect(emitted().request).toEqual([['ada@example.com']]);
    });

    it('asks for the link for the typed address when the email group sends its form, as the main way', () => {
        const senders: Array<() => void> = [];
        const { emitted, unmount } = render(MagicLinkSignInPart, {
            props: {
                data: {},
                email: 'ada@example.com',
                primary: true,
                answerCount: 0,
                componentEnvironment: desktopEnvironment(),
            },
            global: {
                provide: {
                    [emailGroupKey as symbol]: {
                        onSubmit: (send: () => void) => {
                            senders.push(send);
                            return () => senders.splice(senders.indexOf(send), 1);
                        },
                    },
                },
            },
        });
        expect(senders).toHaveLength(1);
        senders[0]();
        expect(emitted().request).toEqual([['ada@example.com']]);
        unmount();
        expect(senders).toHaveLength(0);
    });
});
