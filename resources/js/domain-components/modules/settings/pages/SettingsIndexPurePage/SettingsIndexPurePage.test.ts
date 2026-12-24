import { render, screen, within } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { SettingsIndexPurePage } from '.';
import { settingsIndexEmptyFixture, settingsIndexFixture } from './SettingsIndexPurePage.fixtures';

const show = (fixture = settingsIndexFixture) =>
    render(SettingsIndexPurePage, { props: { ...fixture, componentEnvironment: desktopEnvironment() } });

describe('SettingsIndexPurePage', () => {
    it('is a grid of cards, each a link to the page of one kind of setting, under the name of the page said once', () => {
        show();
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Settings');
        expect(screen.getByRole('link', { name: /Users/ }).getAttribute('href')).toBe('/app/settings/users');
        expect(screen.getByRole('link', { name: /Service accounts/ }).getAttribute('href')).toBe(
            '/app/settings/service-accounts',
        );
        expect(screen.getByRole('link', { name: /Something else/ })).toBeTruthy();
    });

    it("shows a card's count, and draws the settings icon for an icon it does not know", () => {
        show();
        const other = screen.getByRole('link', { name: /Something else/ });
        expect(within(other).getByText('3')).toBeTruthy();
        expect(other.querySelector('svg')).not.toBeNull();
        expect(within(screen.getByRole('link', { name: /Users/ })).queryByText('3')).toBeNull();
    });

    it('says there is nothing, rather than showing an empty grid, when no module has a card', () => {
        show(settingsIndexEmptyFixture);
        expect(screen.getByText('Nothing to set up yet')).toBeTruthy();
        expect(screen.queryAllByRole('link')).toHaveLength(0);
    });

    it('has no back button', () => {
        show();
        expect(screen.queryByRole('button', { name: /back/i })).toBeNull();
    });
});
