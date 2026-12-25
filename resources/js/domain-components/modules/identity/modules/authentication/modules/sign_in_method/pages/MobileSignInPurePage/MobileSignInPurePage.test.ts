import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { phoneEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { MobileSignInPurePage } from '.';
import { mobileSignInFixture, mobileSignInOffFixture } from './MobileSignInPurePage.fixtures';

describe('MobileSignInPurePage', () => {
    it('sends the email and password', async () => {
        const { emitted } = render(MobileSignInPurePage, {
            props: { ...mobileSignInFixture, componentEnvironment: phoneEnvironment() },
        });
        await userEvent.type(screen.getByLabelText(/Email/), 'ada@example.com');
        await userEvent.type(screen.getByLabelText(/Password/), 'a secret');
        await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
        expect(emitted().password).toEqual([['ada@example.com', 'a secret']]);
    });

    it('says so when signing in with a password is off', () => {
        render(MobileSignInPurePage, {
            props: { ...mobileSignInOffFixture, componentEnvironment: phoneEnvironment() },
        });
        expect(screen.queryByRole('button', { name: 'Sign in' })).toBeNull();
        expect(screen.getByText('Signing in with a password is switched off.')).toBeTruthy();
    });

    it('keeps the password out of sight', () => {
        render(MobileSignInPurePage, { props: { ...mobileSignInFixture, componentEnvironment: phoneEnvironment() } });
        expect((screen.getByLabelText(/Password/) as HTMLInputElement).type).toBe('password');
    });

    it('empties the password and keeps the rest when the server answers (a failed send keeps what was typed)', async () => {
        const { rerender } = render(MobileSignInPurePage, {
            props: { ...mobileSignInFixture, componentEnvironment: phoneEnvironment(), answerCount: 0 },
        });
        await userEvent.type(screen.getByLabelText(/Email/), 'ada@example.com');
        await userEvent.type(screen.getByLabelText(/Password/), 'a secret nobody should keep');
        await rerender({ answerCount: 1 });
        expect((screen.getByLabelText(/Password/) as HTMLInputElement).value).toBe('');
        expect((screen.getByLabelText(/Email/) as HTMLInputElement).value).toBe('ada@example.com');
    });
});
