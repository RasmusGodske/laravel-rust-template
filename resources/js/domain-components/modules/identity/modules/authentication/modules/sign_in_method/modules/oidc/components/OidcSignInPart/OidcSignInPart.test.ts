import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { OidcSignInPart, oidcSignInPartData } from '.';

describe('OidcSignInPart', () => {
    it('has a button for each provider that leads to it', async () => {
        const { emitted } = render(OidcSignInPart, {
            props: {
                data: {
                    buttons: [
                        { label: 'Staff', href: '/auth/sign-in/oidc/staff' },
                        { label: 'Partners', href: '/auth/sign-in/oidc/partners' },
                    ],
                },
                email: '',
                primary: false,
                answerCount: 0,
                componentEnvironment: desktopEnvironment(),
            },
        });
        await userEvent.click(screen.getByRole('button', { name: /Partners/ }));
        expect(emitted().provider).toEqual([['/auth/sign-in/oidc/partners']]);
        expect(screen.getAllByRole('button')).toHaveLength(2);
    });

    it('reads what the server sends, and nothing that is not its shape', () => {
        expect(oidcSignInPartData({ buttons: [{ label: 'A', href: '/a' }] })).toEqual({
            buttons: [{ label: 'A', href: '/a' }],
        });
        expect(oidcSignInPartData({ buttons: [{ label: 'A' }] })).toBeNull();
        expect(oidcSignInPartData({})).toBeNull();
        expect(oidcSignInPartData(null)).toBeNull();
    });
});
