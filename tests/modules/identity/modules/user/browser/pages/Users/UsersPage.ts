import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';

/** identity/user/Users: the admin's list of users (domain-components/modules/identity/modules/user/pages/UsersPurePage). */
export class UsersPage extends PageObject {
    readonly landmark = 'Users';
    readonly path = '/adm/users';

    private row(email: string) {
        return this.page.getByRole('row').filter({ hasText: email });
    }

    /** Chooses an entry of the row's menu: what the buttons on a row once were. */
    private async choose(email: string, entry: string): Promise<void> {
        await this.row(email).getByRole('button', { name: 'Actions' }).click();
        await this.page.getByRole('menuitem', { name: entry }).click();
    }

    /** Opens the activity of the user with this email. */
    async openActivityOf(email: string): Promise<void> {
        await this.choose(email, 'Activity');
    }

    /** Disables the user with this email from the row's menu, and enables them again. */
    async disable(email: string): Promise<void> {
        await this.choose(email, 'Disable');
    }

    async enable(email: string): Promise<void> {
        await this.choose(email, 'Enable');
    }

    async assertStatus(email: string, status: 'Active' | 'Disabled'): Promise<void> {
        await expect(this.row(email)).toContainText(status);
    }

    /** Opens the two-factor page of the user with this email. */
    async openTwoFactorOf(email: string): Promise<void> {
        await this.choose(email, 'Two-factor');
    }

    /** The activity page of a person is open: its address holds the actor's id. */
    async assertActivityPageOpen(): Promise<void> {
        await this.assertPath(/\/adm\/actors\/[0-9a-f-]{36}\/activity/);
    }

    async startInvite(): Promise<void> {
        await this.button('Invite a user').click();
    }

    async search(text: string): Promise<void> {
        await this.page.getByRole('textbox', { name: 'Search users' }).fill(text);
    }

    async assertListed(email: string): Promise<void> {
        await expect(this.row(email)).toBeVisible();
    }

    async assertNotListed(email: string): Promise<void> {
        await expect(this.row(email)).toHaveCount(0);
    }

    /** A table in a panel with its count at the foot, the name once, and no back button and no form on the list. */
    async assertShapeOfAnIndexPage(): Promise<void> {
        await expect(this.page.getByRole('columnheader', { name: 'Status' })).toBeVisible();
        await expect(this.page.getByText(/^\d+ users?$/)).toBeVisible();
        await expect(this.page.getByRole('heading', { level: 1, name: 'Users' })).toHaveCount(1);
        await expect(this.page.locator('[data-testid="app-layout--breadcrumb-trail"]')).toHaveCount(0);
        await expect(this.page.getByRole('button', { name: /back/i })).toHaveCount(0);
        await expect(this.page.getByLabel('Email', { exact: true })).toHaveCount(0);
    }
}
