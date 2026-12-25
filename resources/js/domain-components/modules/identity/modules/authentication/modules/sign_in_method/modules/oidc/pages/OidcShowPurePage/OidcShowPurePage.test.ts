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
        await userEvent.click(screen.getByRole('button', { name: /Remove/ }));
        // Nothing is removed by the first press: the consequences are named and the second press does it.
        expect(emitted().remove).toBeUndefined();
        expect(screen.getByText(/stops people signing in through it/)).toBeTruthy();
        await userEvent.click(screen.getByRole('button', { name: 'Keep it' }));
        expect(screen.queryByText(/stops people signing in through it/)).toBeNull();
        await userEvent.click(screen.getByRole('button', { name: /Remove/ }));
        await userEvent.click(screen.getByRole('button', { name: 'Remove the provider' }));
        expect(emitted().remove).toHaveLength(1);
    });

    it('greys a provider the deployment sets, and offers neither saving nor removing', () => {
        show(oidcShowByDeploymentFixture);
        expect(screen.getAllByText(/set by the deployment/i).length).toBeGreaterThan(0);
        expect((screen.getByLabelText('Issuer') as HTMLInputElement).disabled).toBe(true);
        expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
        expect(screen.queryByRole('button', { name: /Remove/ })).toBeNull();
        expect(screen.queryByRole('button', { name: /back/i })).toBeNull();
    });
});
