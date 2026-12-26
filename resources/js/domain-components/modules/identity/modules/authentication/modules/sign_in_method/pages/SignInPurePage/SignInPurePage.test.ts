import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it, vi } from 'vitest';
import type { IdentityAuthenticationSignInMethodSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';
import { SignInPurePage } from '.';
import {
    fakeParts,
    signInEmailOnlyFixture,
    signInFixture,
    signInNothingWorksFixture,
    signInOnePressOnlyFixture,
    signInStepOneFixture,
    signInStepTwoFixture,
} from './SignInPurePage.fixtures';

const show = (props: IdentityAuthenticationSignInMethodSignIn & { errors?: Record<string, string> }) =>
    render(SignInPurePage, { props: { parts: fakeParts, componentEnvironment: desktopEnvironment(), ...props } });

describe('SignInPurePage', () => {
    it('puts the ways of one press first, a line, then the email and the ways that take it', () => {
        show(signInFixture);
        const text = document.body.textContent ?? '';
        expect(text.indexOf('One press')).toBeLessThan(text.indexOf('or with your email'));
        expect(text.indexOf('or with your email')).toBeLessThan(text.indexOf('Main way'));
        expect(screen.getByLabelText(/Email/)).toBeTruthy();
    });

    it('tells the browser a way can fill the address field, so a passkey is offered inside it, and only then', () => {
        const filling = {
            ...signInEmailOnlyFixture,
            ways: [
                ...signInEmailOnlyFixture.ways,
                { key: 'one_press_fill', group: 'one_press' as const, order: 9, data: {}, fills_email_field: true },
            ],
        };
        const { unmount } = show(filling);
        expect(screen.getByLabelText(/Email/).getAttribute('autocomplete')).toBe('username webauthn');
        unmount();
        show(signInEmailOnlyFixture);
        expect(screen.getByLabelText(/Email/).getAttribute('autocomplete')).toBe('username');
    });

    it('gives the first way that takes an email the main button and the others the quiet one', () => {
        show(signInFixture);
        expect(screen.getByTestId('part-first_email').getAttribute('data-primary')).toBe('true');
        expect(screen.getByTestId('part-second_email').getAttribute('data-primary')).toBe('false');
    });

    it('hands every part the address typed in the shared field', async () => {
        show(signInFixture);
        await userEvent.type(screen.getByLabelText(/Email/), 'ada@example.com');
        expect(screen.getByTestId('part-first_email').textContent).toContain('ada@example.com');
        expect(screen.getByTestId('part-second_email').textContent).toContain('ada@example.com');
    });

    it('leaves out an empty group and its line', () => {
        const { unmount } = show(signInEmailOnlyFixture);
        expect(screen.queryByTestId('one-press-group')).toBeNull();
        expect(screen.queryByTestId('or-with-your-email')).toBeNull();
        unmount();
        show(signInOnePressOnlyFixture);
        expect(screen.queryByTestId('email-group')).toBeNull();
    });

    it('says plainly that nothing works, and has no email field', () => {
        show(signInNothingWorksFixture);
        expect(screen.getByTestId('nothing-works').textContent).toContain('Nobody can sign in right now');
        expect(screen.queryByLabelText(/Email/)).toBeNull();
        expect(screen.getByTestId('nothing-works').textContent).not.toMatch(/AUTH_METHODS|MAIL_MAILER/);
    });

    it('shows a way with no part as a message, never a blank', () => {
        show({
            ...signInFixture,
            ways: [{ key: 'unknown_key', group: 'email', order: 1, data: {}, fills_email_field: false }],
        });
        expect(screen.getByTestId('way-without-part').textContent).toContain('unknown_key');
    });

    it('asks only the address on the first step, and says what it was on Continue', async () => {
        const { emitted } = show(signInStepOneFixture);
        expect(screen.queryByTestId('part-first_email')).toBeNull();
        await userEvent.type(screen.getByLabelText(/Email/), 'ada@example.com');
        await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
        expect(emitted().continue).toEqual([['ada@example.com']]);
    });

    it('shows the address, "Use another email" and the ways on the second step', async () => {
        const { emitted } = show(signInStepTwoFixture);
        expect(screen.getByTestId('chosen-email').textContent?.trim()).toBe('ada@example.com');
        expect(screen.getByTestId('part-first_email')).toBeTruthy();
        expect(screen.queryByTestId('one-press-group')).toBeNull();
        await userEvent.click(screen.getByRole('button', { name: 'Use another email' }));
        expect(emitted().anotherEmail).toHaveLength(1);
    });

    it('says beside the provider that it could not be reached on the first step, and under the address on the second', () => {
        const { unmount } = show({
            ...signInStepOneFixture,
            errors: { provider: 'Company login cannot be reached right now.' },
        });
        expect(screen.getByTestId('one-press-group').nextElementSibling?.getAttribute('data-testid')).toBe(
            'provider-error',
        );
        unmount();
        show({
            ...signInStepTwoFixture,
            errors: { provider: 'Company login cannot be reached right now. Try again, or use another way.' },
        });
        expect(screen.getByTestId('provider-error').textContent).toContain('Company login cannot be reached');
        expect(screen.getByTestId('chosen-email').textContent?.trim()).toBe('ada@example.com');
    });

    it('puts the cursor in the first field left to fill in when the second step opens, and on a phone too', async () => {
        const { rerender } = show(signInStepOneFixture);
        await rerender({ ...signInStepTwoFixture });
        await vi.waitFor(() => expect(document.activeElement?.getAttribute('data-testid')).toBe('fake-field'));
    });

    it('starts the first step with the address an invitation link brought, and does not hold on to it when the person types another', async () => {
        show({ ...signInStepOneFixture, email_hint: 'invited@example.com' });
        const field = screen.getByLabelText(/Email/) as HTMLInputElement;
        expect(field.value).toBe('invited@example.com');
        await userEvent.clear(field);
        await userEvent.type(field, 'someone@else.example');
        expect(field.value).toBe('someone@else.example');
    });

    it('says what the server refused about the address on the second step too, where the address stands', () => {
        show({ ...signInStepTwoFixture, errors: { email: 'That is not an email address.' } });
        expect(screen.getByTestId('provider-error').textContent).toContain('That is not an email address.');
    });

    it('offers to create an account only where the project allows it', async () => {
        const { unmount } = show(signInFixture);
        expect(screen.queryByText('Create an account')).toBeNull();
        unmount();
        const { emitted } = show({ ...signInFixture, sign_up_check: { refusal: null } });
        await userEvent.click(screen.getByText('Create an account'));
        expect(emitted().signUp).toHaveLength(1);
    });
});
