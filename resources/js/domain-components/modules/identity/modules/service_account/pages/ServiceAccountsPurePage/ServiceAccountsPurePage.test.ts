import userEvent from '@testing-library/user-event';
import { render, screen, within } from '@testing-library/vue';
import {
    desktopEnvironment,
    phoneEnvironment,
} from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { ServiceAccountsPurePage } from '.';
import {
    serviceAccountsClosedFixture,
    serviceAccountsEmptyFixture,
    serviceAccountsFixture,
    serviceAccountsNewTokenFixture,
} from './ServiceAccountsPurePage.fixtures';

const show = (fixture = serviceAccountsFixture) => {
    // The dialog opens in the viewport it is given, as it does on the page.
    const viewport = document.createElement('div');
    document.body.appendChild(viewport);
    return render(ServiceAccountsPurePage, {
        props: { ...fixture, componentEnvironment: desktopEnvironment({ viewport }) },
    });
};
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

    it('has a menu on every row, and makes an account in a dialog with a Cancel, not in a form on the list', async () => {
        const { emitted } = show();
        expect(screen.getAllByRole('button', { name: 'Actions' })).toHaveLength(2);
        expect(screen.queryByLabelText(/^Name/, { selector: 'input' })).toBeNull();
        await userEvent.click(screen.getByRole('button', { name: 'Create service account' }));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeTruthy();
        await userEvent.type(within(dialog).getByLabelText(/^Name/), 'Deploy bot');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Create service account' }));
        expect(emitted().create).toEqual([['Deploy bot']]);
    });

    it('says what a service account is, and offers the first one, when there is none; and offers nothing to whoever may not', () => {
        const { unmount } = show(serviceAccountsEmptyFixture);
        expect(screen.getByText('No service accounts yet')).toBeTruthy();
        expect(screen.getAllByRole('button', { name: 'Create service account' })).toHaveLength(2);
        unmount();
        show(serviceAccountsClosedFixture);
        expect(screen.queryByRole('button', { name: 'Create service account' })).toBeNull();
    });

    it("is rows on a phone, with the search above and no table, and the row's Actions beside each", () => {
        render(ServiceAccountsPurePage, {
            props: { ...serviceAccountsFixture, componentEnvironment: phoneEnvironment() },
        });
        expect(screen.queryByRole('table')).toBeNull();
        expect(screen.getByTestId('service-account-rows').querySelectorAll('li')).toHaveLength(2);
        expect(screen.getAllByRole('button', { name: 'Actions' })).toHaveLength(2);
    });
});
