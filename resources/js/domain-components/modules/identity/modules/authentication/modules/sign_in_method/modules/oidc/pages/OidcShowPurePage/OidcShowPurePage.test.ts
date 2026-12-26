import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { OidcShowPurePage } from '.';
import { oidcShowByDeploymentFixture, oidcShowFixture } from './OidcShowPurePage.fixtures';

const show = (fixture = oidcShowFixture) => {
    // The confirmation opens in the viewport it is given, as it does on the page.
    const viewport = document.createElement('div');
    document.body.appendChild(viewport);
    return render(OidcShowPurePage, {
        props: { ...fixture, errors: {}, processing: false, componentEnvironment: desktopEnvironment({ viewport }) },
    });
};

describe('OidcShowPurePage', () => {
    it('shows an added provider with its key fixed, a secret only as set, and a way to change and to remove it', async () => {
        const { emitted } = show();
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partners');
        expect((screen.getByLabelText('Key') as HTMLInputElement).disabled).toBe(true);
        expect(screen.getByText('Set')).toBeTruthy();
        expect((screen.getByLabelText('Client secret') as HTMLInputElement).value).toBe('');
        await userEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(emitted().save).toHaveLength(1);
        // Removing is not a button of its own: it is in the page's Actions menu (a menu needs a real browser: the browser test opens it and
        // proves the question that names what stops working, and that nothing goes before the second press).
        expect(screen.getByRole('button', { name: 'Actions' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: /Remove/ })).toBeNull();
    });

    it('shows the email domains the provider owns, keeps them when saved, and sends what is typed', async () => {
        const { emitted } = show({
            ...oidcShowFixture,
            provider: { ...oidcShowFixture.provider, email_domains: 'partners.example,other.example' },
        });
        const field = screen.getByLabelText('Email domains') as HTMLInputElement;
        expect(field.value).toBe('partners.example,other.example');
        await userEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect((emitted().save as unknown[][])[0]![0]).toMatchObject({
            email_domains: 'partners.example,other.example',
        });
        await userEvent.clear(field);
        await userEvent.type(field, 'new.example');
        await userEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect((emitted().save as unknown[][])[1]![0]).toMatchObject({ email_domains: 'new.example' });
    });

    it('greys a provider the deployment sets, and offers neither saving nor removing', () => {
        show(oidcShowByDeploymentFixture);
        expect(screen.getAllByText(/set by the deployment/i).length).toBeGreaterThan(0);
        expect((screen.getByLabelText('Issuer') as HTMLInputElement).disabled).toBe(true);
        expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Actions' })).toBeNull();
        expect(screen.queryByRole('button', { name: /back/i })).toBeNull();
    });
});
