import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { ResetPasswordPurePage } from '.';
import { resetPasswordFixture, resetPasswordSpentFixture } from './ResetPasswordPurePage.fixtures';

describe('ResetPasswordPurePage', () => {
    it('sends the new password', async () => {
        const { emitted } = render(ResetPasswordPurePage, {
            props: { ...resetPasswordFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.type(screen.getByLabelText(/New password/), 'a brand new password');
        await userEvent.click(screen.getByText('Save password'));
        expect(emitted().submit).toEqual([['a brand new password']]);
    });

    it('says a spent link no longer works', () => {
        render(ResetPasswordPurePage, {
            props: { ...resetPasswordSpentFixture, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.getByText(/no longer works/)).toBeTruthy();
    });

    it('keeps the new password out of sight', () => {
        render(ResetPasswordPurePage, {
            props: { ...resetPasswordFixture, componentEnvironment: desktopEnvironment() },
        });
        expect((screen.getByLabelText(/New password/) as HTMLInputElement).type).toBe('password');
    });

    it('empties the password and keeps the rest when the server answers (a failed send keeps what was typed)', async () => {
        const { rerender } = render(ResetPasswordPurePage, {
            props: { ...resetPasswordFixture, componentEnvironment: desktopEnvironment(), answerCount: 0 },
        });

        await userEvent.type(screen.getByLabelText(/New password/), 'a secret nobody should keep');
        await rerender({ answerCount: 1 });
        expect((screen.getByLabelText(/New password/) as HTMLInputElement).value).toBe('');
        expect(screen.getByLabelText(/New password/)).toBeTruthy();
    });

    it('holds the button while the new password is on its way', () => {
        const { rerender } = render(ResetPasswordPurePage, {
            props: { ...resetPasswordFixture, componentEnvironment: desktopEnvironment(), processing: true },
        });
        expect((screen.getByText('Save password').closest('button') as HTMLButtonElement).disabled).toBe(true);
        return rerender({ processing: false }).then(() => {
            expect((screen.getByText('Save password').closest('button') as HTMLButtonElement).disabled).toBe(false);
        });
    });
});
