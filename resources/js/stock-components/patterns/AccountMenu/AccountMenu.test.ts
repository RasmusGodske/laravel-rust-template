import { screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { accountMenuStories } from './AccountMenu.fixtures';
import { renderAccountMenu } from './AccountMenu.harness';

const story = (name: string) => accountMenuStories.find((each) => each.name === name)!.args;

describe('AccountMenu', () => {
    it('is one compact button with the avatar, the name and the second line, and no menu until it is clicked', () => {
        const h = renderAccountMenu(story('Ordinary'));
        expect(h.button().textContent).toContain('Mette Holm');
        expect(h.button().textContent).toContain('mette@example.net');
        expect(screen.queryByRole('menu')).toBeNull();
    });

    it('opens a menu with the email at the top, the entries, and a separator before the last group', async () => {
        const h = renderAccountMenu(story('Ordinary'), { open: true });
        const menu = await h.findMenu();
        expect(menu.textContent).toContain('mette@example.net');
        expect(screen.getAllByRole('menuitem').map((item) => item.textContent?.trim())).toEqual([
            'Personal settings',
            'Security',
            'Sign out',
        ]);
        expect(screen.getAllByRole('separator').length).toBe(1);
    });

    it('shows the label it is told for the top of the menu instead of the second line', async () => {
        const h = renderAccountMenu(story('Ordinary'), { open: true, menuLabel: 'Signed in as Mette' });
        const menu = await h.findMenu();
        expect(menu.textContent).toContain('Signed in as Mette');
    });

    it('says which entry was chosen', async () => {
        const h = renderAccountMenu(story('Admin'), { open: true });
        await userEvent.click(await screen.findByRole('menuitem', { name: 'Administration' }));
        expect(h.chosen()).toEqual(['administration']);
    });

    it('is the avatar alone in the strip of icons', () => {
        const h = renderAccountMenu(story('Strip'));
        expect(h.button().textContent?.trim()).not.toContain('Mette Holm');
        expect(h.button().textContent).not.toContain('mette@example.net');
    });

    it('has a place for a project\'s own entries and for a line at the bottom, and shows neither unless they are given', async () => {
        const plain = renderAccountMenu(story('Ordinary'), { open: true });
        await plain.findMenu();
        expect(screen.queryByText('Billing')).toBeNull();
        expect(screen.queryByText('Version 1.4.2')).toBeNull();
        plain.unmount();
        const added = renderAccountMenu(story('WithAProjectsOwnLine'), { open: true, extra: 'Billing' });
        await added.findMenu();
        expect(screen.getByText('Billing')).toBeTruthy();
        expect(screen.getByText('Version 1.4.2')).toBeTruthy();
    });
});
