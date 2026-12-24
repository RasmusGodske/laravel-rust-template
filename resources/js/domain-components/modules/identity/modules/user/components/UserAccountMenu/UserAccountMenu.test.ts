import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { UserAccountMenu } from '.';
import { userAccountMenuStories } from './UserAccountMenu.fixtures';

const story = (name: string) => userAccountMenuStories.find((each) => each.name === name)!.args;
const draw = (name: string, open = true) =>
    render(UserAccountMenu, { props: { ...story(name), open, componentEnvironment: desktopEnvironment() } });
const entries = () => screen.getAllByRole('menuitem').map((item) => item.textContent?.trim());

describe('UserAccountMenu', () => {
    it('offers personal settings, security and sign out, and no way to the administration: that is reached from Settings', async () => {
        draw('Sidebar');
        await screen.findByRole('menu');
        expect(entries()).toEqual(['Personal settings', 'Security', 'Sign out']);
    });

    it('shows the email alone at the top of the menu', async () => {
        draw('Sidebar');
        const menu = await screen.findByRole('menu');
        expect(menu.textContent).toContain('mette@example.net');
        expect(menu.textContent).not.toContain('Mette Holm');
    });

    it('says which entry was chosen', async () => {
        const { emitted } = draw('Sidebar');
        await userEvent.click(await screen.findByRole('menuitem', { name: 'Security' }));
        expect(emitted().choose).toEqual([['security']]);
    });

    it('is the avatar alone in the strip of icons', () => {
        draw('Strip', false);
        expect(screen.getByRole('button', { name: 'Account' }).textContent).not.toContain('mette@example.net');
    });
});
