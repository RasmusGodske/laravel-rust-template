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
});
