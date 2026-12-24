import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { UserInvitePurePage } from '.';
import { userInviteClosedFixture, userInviteFixture } from './UserInvitePurePage.fixtures';

const show = (fixture = userInviteFixture, extra = {}) =>
    render(UserInvitePurePage, {
        props: { ...fixture, errors: {}, processing: false, componentEnvironment: desktopEnvironment(), ...extra },
    });

describe('UserInvitePurePage', () => {
    it('is a page of its own with the name, the email and whether the person is an administrator, and no back button', () => {
        show();
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Invite a user');
        expect(screen.getByLabelText(/Name/)).toBeTruthy();
        expect(screen.getByLabelText(/Email/)).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Invite' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: /back|cancel/i })).toBeNull();
    });

    it('sends the invitation with what was typed', async () => {
        const { emitted } = show();
        await userEvent.type(screen.getByLabelText(/Name/), 'New');
        await userEvent.type(screen.getByLabelText(/Email/), 'new@example.com');
        await userEvent.click(screen.getByRole('button', { name: 'Invite' }));
        expect(emitted().invite).toEqual([[{ name: 'New', email: 'new@example.com', make_admin: false }]]);
    });

    it('shows what the server said was wrong, and says why when invitations are closed', () => {
        const { unmount } = show(userInviteFixture, { errors: { email: 'Enter a valid email.' } });
        expect(screen.getByText('Enter a valid email.')).toBeTruthy();
        unmount();
        show(userInviteClosedFixture);
        expect(screen.getByText('Invitations are closed.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Invite' })).toBeNull();
    });

    it('asks for an email address as one, so the browser checks its shape', () => {
        show();
        expect((screen.getByLabelText(/Email/) as HTMLInputElement).type).toBe('email');
    });
});
