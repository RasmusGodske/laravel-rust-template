import userEvent from '@testing-library/user-event';
import { render, screen, within } from '@testing-library/vue';
import {
    desktopEnvironment,
    phoneEnvironment,
} from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { UsersPurePage } from '.';
import { usersClosedFixture, usersEmptyFixture, usersFixture } from './UsersPurePage.fixtures';

const show = (fixture = usersFixture) => {
    // The dialog opens in the viewport it is given, as it does on the page.
    const viewport = document.createElement('div');
    document.body.appendChild(viewport);
    return render(UsersPurePage, { props: { ...fixture, componentEnvironment: desktopEnvironment({ viewport }) } });
};
const names = () =>
    screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[0]!.textContent?.trim());

describe('UsersPurePage', () => {
    it('is a table: name, email, role, and the status as a mark with a word, with the count at the foot', () => {
        show();
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Users');
        expect(screen.getAllByRole('columnheader').map((header) => header.textContent?.trim())).toEqual(
            expect.arrayContaining(['Name', 'Email', 'Role', 'Status']),
        );
        expect(screen.getByText('Active')).toBeTruthy();
        expect(screen.getByText('Disabled')).toBeTruthy();
        expect(screen.getByText('Erased')).toBeTruthy();
        expect(screen.getByText('3 users')).toBeTruthy();
    });

    it('sorts by name and narrows by search, with a way to clear it', async () => {
        show();
        expect(names()).toEqual(['Ada Lovelace', 'Erased user', 'Grace Hopper']);
        await userEvent.click(screen.getByRole('button', { name: /Name/ }));
        expect(names()).toEqual(['Grace Hopper', 'Erased user', 'Ada Lovelace']);
        await userEvent.type(screen.getByRole('textbox', { name: 'Search users' }), 'hopper');
        await new Promise((resolve) => setTimeout(resolve, 300));
        expect(names()).toEqual(['Grace Hopper']);
        await userEvent.clear(screen.getByRole('textbox', { name: 'Search users' }));
        await userEvent.type(screen.getByRole('textbox', { name: 'Search users' }), 'nobody like it');
        await new Promise((resolve) => setTimeout(resolve, 300));
        expect(screen.getByText('No user matches')).toBeTruthy();
        await userEvent.click(screen.getByRole('button', { name: 'Clear all' }));
        expect(names()).toHaveLength(3);
    });

    it('has a menu on every row (its choices are proved in the browser test: a menu needs a real browser)', () => {
        show();
        expect(screen.getAllByRole('button', { name: 'Actions' })).toHaveLength(3);
    });

    it('opens the invitation in a dialog with a Cancel, only for whoever may invite, and leaves no form on the list', async () => {
        const { emitted, unmount } = show();
        expect(screen.queryByLabelText(/Email/, { selector: 'input' })).toBeNull();
        expect(screen.queryByRole('button', { name: /back/i })).toBeNull();
        await userEvent.click(screen.getByRole('button', { name: 'Invite a user' }));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeTruthy();
        await userEvent.type(within(dialog).getByLabelText(/^Name/), 'Ada Lovelace');
        await userEvent.type(within(dialog).getByLabelText(/^Email/), 'ada@example.com');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Invite' }));
        expect(emitted().invite).toEqual([[{ name: 'Ada Lovelace', email: 'ada@example.com', make_admin: false }]]);
        unmount();
        show(usersClosedFixture);
        expect(screen.queryByRole('button', { name: 'Invite a user' })).toBeNull();
    });

    it('says there is no one, and offers the first invitation, when the list is empty', () => {
        show(usersEmptyFixture);
        expect(screen.getByText('No users yet')).toBeTruthy();
        expect(screen.getAllByRole('button', { name: 'Invite a user' })).toHaveLength(2);
    });

    it("is rows on a phone, with the search above and no table, and the row's Actions beside each", () => {
        render(UsersPurePage, { props: { ...usersFixture, componentEnvironment: phoneEnvironment() } });
        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.getByTestId('user-rows').querySelectorAll('li')).toHaveLength(usersFixture.users.length);
        expect(screen.getAllByRole('button', { name: 'Actions' })).toHaveLength(usersFixture.users.length);
    });
});
