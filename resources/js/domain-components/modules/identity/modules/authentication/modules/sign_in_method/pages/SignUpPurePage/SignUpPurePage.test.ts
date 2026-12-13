import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { SignUpPurePage } from '.';
import { signUpFixture, signUpWithoutPasswordFixture } from './SignUpPurePage.fixtures';

describe('SignUpPurePage', () => {
    it('asks for a password only when that method is on', () => {
        const { unmount } = render(SignUpPurePage, {
            props: { ...signUpFixture, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.getByLabelText(/Password/)).toBeTruthy();
        unmount();
        render(SignUpPurePage, {
            props: { ...signUpWithoutPasswordFixture, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.queryByLabelText(/Password/)).toBeNull();
    });

    it('sends what was typed', async () => {
        const { emitted } = render(SignUpPurePage, {
            props: { ...signUpFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.type(screen.getByLabelText(/Name/), 'Grace');
        await userEvent.type(screen.getByLabelText(/Email/), 'grace@example.com');
        await userEvent.type(screen.getByLabelText(/Password/), 'a long secret');
        await userEvent.click(screen.getByText('Create account'));
        expect(emitted().submit).toEqual([['Grace', 'grace@example.com', 'a long secret']]);
    });
});
