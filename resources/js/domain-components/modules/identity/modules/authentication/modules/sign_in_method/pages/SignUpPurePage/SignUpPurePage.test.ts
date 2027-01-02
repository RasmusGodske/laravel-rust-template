import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { SignUpPurePage } from '.';
import { fakeSignUpParts, signUpFixture, signUpWithoutWaysFixture } from './SignUpPurePage.fixtures';

describe('SignUpPurePage', () => {
    it('asks for what a way asks for only when that way is there', () => {
        const { unmount } = render(SignUpPurePage, {
            props: { ...signUpFixture, parts: fakeSignUpParts, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.getByLabelText('A secret')).toBeTruthy();
        unmount();
        render(SignUpPurePage, {
            props: { ...signUpWithoutWaysFixture, parts: fakeSignUpParts, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.queryByLabelText('A secret')).toBeNull();
    });

    it('sends what was typed', async () => {
        const { emitted } = render(SignUpPurePage, {
            props: { ...signUpFixture, parts: fakeSignUpParts, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.type(screen.getByLabelText(/Name/), 'Grace');
        await userEvent.type(screen.getByLabelText(/Email/), 'grace@example.com');
        await userEvent.type(screen.getByLabelText('A secret'), 'a long secret');
        await userEvent.click(screen.getByText('Create account'));
        expect(emitted().submit).toEqual([['Grace', 'grace@example.com', { a_secret: 'a long secret' }]]);
    });

    it('keeps the password out of sight and tells the browser what each field is', () => {
        render(SignUpPurePage, {
            props: { ...signUpFixture, parts: fakeSignUpParts, componentEnvironment: desktopEnvironment() },
        });
        expect((screen.getByLabelText('A secret') as HTMLInputElement).type).toBe('password');
        expect((screen.getByLabelText(/Email/) as HTMLInputElement).type).toBe('email');
    });

    it('holds the button while the form is on its way', async () => {
        const { rerender } = render(SignUpPurePage, {
            props: {
                ...signUpFixture,
                parts: fakeSignUpParts,
                componentEnvironment: desktopEnvironment(),
                processing: true,
            },
        });
        expect((screen.getByText('Create account').closest('button') as HTMLButtonElement).disabled).toBe(true);
        await rerender({ processing: false });
        expect((screen.getByText('Create account').closest('button') as HTMLButtonElement).disabled).toBe(false);
    });
});
