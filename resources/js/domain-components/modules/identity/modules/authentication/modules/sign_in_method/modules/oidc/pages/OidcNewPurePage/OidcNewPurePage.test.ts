import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { OidcNewPurePage } from '.';
import { oidcNewFixture, oidcNewRefusedFixture } from './OidcNewPurePage.fixtures';

const show = (fixture = oidcNewFixture, extra = {}) =>
    render(OidcNewPurePage, {
        props: { ...fixture, errors: {}, processing: false, componentEnvironment: desktopEnvironment(), ...extra },
    });

describe('OidcNewPurePage', () => {
    it('asks for the fields of a provider, the key among them, with no back button', () => {
        show();
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Create provider');
        for (const label of [
            'Button label',
            'Key',
            'Issuer',
            'Client id',
            'Client secret',
            'Groups claim',
            'Admin group',
        ]) {
            expect(screen.getByLabelText(label)).toBeTruthy();
        }
        expect((screen.getByLabelText('Key') as HTMLInputElement).disabled).toBe(false);
        expect(screen.queryByRole('button', { name: /back/i })).toBeNull();
    });

    it('sends what was typed', async () => {
        const { emitted } = show();
        await userEvent.type(screen.getByLabelText('Button label'), 'Staff');
        await userEvent.type(screen.getByLabelText('Key'), 'staff');
        await userEvent.type(screen.getByLabelText('Issuer'), 'https://login.example.com');
        await userEvent.type(screen.getByLabelText('Client id'), 'app');
        await userEvent.type(screen.getByLabelText('Client secret'), 's3cret');
        await userEvent.click(screen.getByRole('button', { name: 'Create provider' }));
        const sent = (emitted().save as unknown[][])[0][0] as Record<string, string>;
        expect(sent).toMatchObject({
            label: 'Staff',
            key: 'staff',
            issuer: 'https://login.example.com',
            client_secret: 's3cret',
        });
    });

    it('shows what the server said was wrong, and says why when it is not allowed', () => {
        const { unmount } = show(oidcNewFixture, { errors: { key: 'That key is taken.' } });
        expect(screen.getByText('That key is taken.')).toBeTruthy();
        unmount();
        show(oidcNewRefusedFixture);
        expect(screen.getByText('Only an admin can manage providers.')).toBeTruthy();
    });
});
