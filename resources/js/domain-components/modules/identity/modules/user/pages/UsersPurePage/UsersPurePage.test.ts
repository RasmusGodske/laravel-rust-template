import userEvent from '@testing-library/user-event';
import { render, screen, within } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { UsersPurePage } from '.';
import { usersClosedFixture, usersEmptyFixture, usersFixture } from './UsersPurePage.fixtures';

const show = (fixture = usersFixture) =>
    render(UsersPurePage, { props: { ...fixture, componentEnvironment: desktopEnvironment() } });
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

    it('has a menu on every row (its choices are proved in the browser tests: Activity, Disable and Enable; a menu needs a real browser)', () => {
        show();
        expect(screen.getAllByRole('button', { name: 'Actions' })).toHaveLength(3);
    });

    it('offers the invitation as a page of its own, only to whoever may invite, and has no form and no back button on the list', async () => {
        const { emitted, unmount } = show();
        expect(screen.queryByLabelText(/Email/, { selector: 'input' })).toBeNull();
        expect(screen.queryByRole('button', { name: /back/i })).toBeNull();
        await userEvent.click(screen.getByRole('button', { name: 'Invite a user' }));
        expect(emitted().invite).toHaveLength(1);
        unmount();
        show(usersClosedFixture);
        expect(screen.queryByRole('button', { name: 'Invite a user' })).toBeNull();
    });

    it('says there is no one, and offers the first invitation, when the list is empty', () => {
        show(usersEmptyFixture);
        expect(screen.getByText('No users yet')).toBeTruthy();
        expect(screen.getAllByRole('button', { name: 'Invite a user' })).toHaveLength(2);
    });
});
