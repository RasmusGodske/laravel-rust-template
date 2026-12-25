import userEvent from '@testing-library/user-event';
import { render, screen, within } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { ServiceAccountsPurePage } from '.';
import {
    serviceAccountsClosedFixture,
    serviceAccountsEmptyFixture,
    serviceAccountsFixture,
    serviceAccountsNewTokenFixture,
} from './ServiceAccountsPurePage.fixtures';

const show = (fixture = serviceAccountsFixture) =>
    render(ServiceAccountsPurePage, { props: { ...fixture, componentEnvironment: desktopEnvironment() } });
const names = () =>
    screen
        .getAllByRole('row')
        .slice(1)
        .map((row) => within(row).getAllByRole('cell')[0]!.textContent?.trim());

describe('ServiceAccountsPurePage', () => {
    it('shows a new token secret once', () => {
        show(serviceAccountsNewTokenFixture);
        expect(screen.getByText('tok_example')).toBeTruthy();
    });

    it('is a table: name and the status as a mark with a word, with the count at the foot', () => {
        show();
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Service accounts');
        expect(screen.getByText('Active')).toBeTruthy();
        expect(screen.getByText('Disabled')).toBeTruthy();
        expect(screen.getByText('2 service accounts')).toBeTruthy();
        expect(names()).toEqual(['Deployer', 'Old importer']);
    });

    it('narrows by search, and says so when nothing is left, with a way to clear it', async () => {
        show();
        await userEvent.type(screen.getByRole('textbox', { name: 'Search service accounts' }), 'zzz');
        await new Promise((resolve) => setTimeout(resolve, 300));
        expect(screen.getByText('No service account matches')).toBeTruthy();
        await userEvent.click(screen.getByRole('button', { name: 'Clear all' }));
        expect(names()).toHaveLength(2);
    });

    it('has a menu on every row, and asks for a new account as a page of its own', async () => {
        const { emitted } = show();
        expect(screen.getAllByRole('button', { name: 'Actions' })).toHaveLength(2);
        expect(screen.queryByLabelText(/Create service account/, { selector: 'input' })).toBeNull();
        await userEvent.click(screen.getByRole('button', { name: 'Create service account' }));
        expect(emitted().create).toHaveLength(1);
    });

    it('says what a service account is, and offers the first one, when there is none; and offers nothing to whoever may not', () => {
        const { unmount } = show(serviceAccountsEmptyFixture);
        expect(screen.getByText('No service accounts yet')).toBeTruthy();
        expect(screen.getAllByRole('button', { name: 'Create service account' })).toHaveLength(2);
        unmount();
        show(serviceAccountsClosedFixture);
        expect(screen.queryByRole('button', { name: 'Create service account' })).toBeNull();
    });
});
