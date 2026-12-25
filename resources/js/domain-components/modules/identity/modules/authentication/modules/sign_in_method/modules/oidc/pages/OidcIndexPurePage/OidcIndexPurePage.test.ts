import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import {
    desktopEnvironment,
    phoneEnvironment,
} from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { OidcIndexPurePage } from '.';
import { oidcIndexEmptyFixture, oidcIndexFixture } from './OidcIndexPurePage.fixtures';

const show = (fixture = oidcIndexFixture) =>
    render(OidcIndexPurePage, { props: { ...fixture, componentEnvironment: desktopEnvironment() } });

describe('OidcIndexPurePage', () => {
    it('lists the providers with where each comes from, the deployment’s greyed and an overridden row marked', () => {
        show();
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('OpenID Connect providers');
        expect(screen.getByRole('link', { name: 'Staff' }).getAttribute('href')).toBe(
            '/app/settings/sign-in/oidc/staff',
        );
        expect(screen.getByText('Set by the deployment')).toBeTruthy();
        expect(screen.getByText('Added')).toBeTruthy();
        expect(screen.getByText('Overridden by the deployment')).toBeTruthy();
        expect(screen.getByText('3 providers')).toBeTruthy();
    });

    it('offers to add a provider as a link, and says there are none when there are none', () => {
        const listed = show();
        expect(screen.getByRole('link', { name: /Create provider/ }).getAttribute('href')).toBe(
            '/app/settings/sign-in/oidc/create',
        );
        listed.unmount();
        const { unmount } = show(oidcIndexEmptyFixture);
        expect(screen.getByText('No providers yet')).toBeTruthy();
        // Providers are added on a page of their own: the empty list says so and leads there (`empty-display.made-elsewhere`).
        expect(screen.getAllByRole('link', { name: 'Create provider' })).toHaveLength(2);
        unmount();
    });

    it('asks to go straight to the provider, with no back button', async () => {
        const { emitted } = show();
        await userEvent.click(screen.getByRole('switch'));
        expect(emitted().goStraight).toEqual([[true]]);
        expect(screen.queryByRole('button', { name: /back/i })).toBeNull();
    });

    it('has an Open button on each row, where a row can only be opened', () => {
        show();
        expect(screen.getAllByRole('link', { name: 'Open' })).toHaveLength(oidcIndexFixture.providers.length);
    });

    it('is rows on a phone: no table, and an Open button on each row', () => {
        render(OidcIndexPurePage, { props: { ...oidcIndexFixture, componentEnvironment: phoneEnvironment() } });
        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.getByTestId('provider-rows').querySelectorAll('li')).toHaveLength(
            oidcIndexFixture.providers.length,
        );
    });

    it('shows what the server refused beside the switch', () => {
        render(OidcIndexPurePage, {
            props: {
                ...oidcIndexFixture,
                errors: { go_straight: 'It cannot be switched now.' },
                componentEnvironment: desktopEnvironment(),
            },
        });
        expect(screen.getByRole('alert').textContent).toContain('It cannot be switched now.');
    });
});
