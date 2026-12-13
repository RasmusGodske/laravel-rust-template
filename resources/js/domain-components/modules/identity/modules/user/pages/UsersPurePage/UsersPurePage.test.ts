import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { UsersPurePage } from '.';
import { usersClosedFixture, usersFixture } from './UsersPurePage.fixtures';

describe('UsersPurePage', () => {
    it('offers actions by state, and none for an erased user', () => {
        render(UsersPurePage, { props: { ...usersFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText('Disable')).toBeTruthy();
        expect(screen.getByText('Enable')).toBeTruthy();
        expect(screen.getAllByText('Erase')).toHaveLength(2);
    });

    it('hides the invitation form when invitations are closed', () => {
        render(UsersPurePage, { props: { ...usersClosedFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.queryByText('Invite a user')).toBeNull();
    });

    it('asks to disable, enable and erase', async () => {
        const { emitted } = render(UsersPurePage, {
            props: { ...usersFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.click(screen.getByText('Disable'));
        await userEvent.click(screen.getByText('Enable'));
        await userEvent.click(screen.getAllByText('Erase')[0]!);
        expect(emitted().disable).toEqual([['u1']]);
        expect(emitted().enable).toEqual([['u2']]);
        expect(emitted().erase).toEqual([['u1']]);
    });

    it('asks for what a user did', async () => {
        const { emitted } = render(UsersPurePage, {
            props: { ...usersFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.click(screen.getAllByText('Activity')[0]!);
        expect(emitted().activity).toEqual([['u1']]);
    });

    it('sends an invitation', async () => {
        const { emitted } = render(UsersPurePage, {
            props: { ...usersFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.type(screen.getAllByLabelText(/Name/)[0]!, 'New');
        await userEvent.type(screen.getAllByLabelText(/Email/)[0]!, 'new@example.com');
        await userEvent.click(screen.getByText('Invite'));
        expect(emitted().invite).toEqual([['New', 'new@example.com', false]]);
    });
});
