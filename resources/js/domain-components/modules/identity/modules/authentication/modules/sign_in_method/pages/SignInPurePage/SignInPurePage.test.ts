import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { SignInPurePage } from '.';
import { signInFixture, signInPasswordOnlyFixture } from './SignInPurePage.fixtures';

describe('SignInPurePage', () => {
    it('offers only the methods that are on', () => {
        render(SignInPurePage, { props: { ...signInPasswordOnlyFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText('Forgot password')).toBeTruthy();
        expect(screen.queryByText('Email me a sign-in link')).toBeNull();
        expect(screen.queryByText('Sign in with Google')).toBeNull();
    });

    it('keeps the password out of sight and tells the browser what each field is', () => {
        render(SignInPurePage, { props: { ...signInPasswordOnlyFixture, componentEnvironment: desktopEnvironment() } });
        expect((screen.getByLabelText(/Password/) as HTMLInputElement).type).toBe('password');
        expect((screen.getByLabelText(/Email/) as HTMLInputElement).type).toBe('email');
    });

    it('offers every method that is on', () => {
        render(SignInPurePage, { props: { ...signInFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText('Email me a sign-in link')).toBeTruthy();
        expect(screen.getByText('Sign in with Google')).toBeTruthy();
    });

    it('sends the email and password', async () => {
        const { emitted } = render(SignInPurePage, {
            props: { ...signInFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.type(screen.getByLabelText(/Email/), 'ada@example.com');
        await userEvent.type(screen.getByLabelText(/Password/), 'a secret');
        await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
        expect(emitted().password).toEqual([['ada@example.com', 'a secret']]);
    });

    it('asks for a magic link and a provider', async () => {
        const { emitted } = render(SignInPurePage, {
            props: { ...signInFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.type(screen.getByLabelText(/Email/), 'ada@example.com');
        await userEvent.click(screen.getByText('Email me a sign-in link'));
        await userEvent.click(screen.getByText('Sign in with Google'));
        expect(emitted().magicLink).toEqual([['ada@example.com']]);
        expect(emitted().method).toEqual([['/auth/sign-in/oidc/google']]);
    });

    it('offers a passkey only when the method is on', async () => {
        const { emitted } = render(SignInPurePage, {
            props: { ...signInFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.click(screen.getByText('Sign in with a passkey'));
        expect(emitted().passkey).toHaveLength(1);
    });

    it('hides the passkey button when the method is off', () => {
        render(SignInPurePage, {
            props: { ...signInPasswordOnlyFixture, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.queryByText('Sign in with a passkey')).toBeNull();
    });
});
