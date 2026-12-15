import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';

/** actor_management/Users: the admin's list of users. */
export class UsersPage extends PageObject {
    readonly landmark = 'Users';
    readonly path = '/adm/users';

    /** Opens the activity of the user with this email. */
    async openActivityOf(email: string): Promise<void> {
        await this.page
            .getByRole('listitem')
            .filter({ hasText: email })
            .getByRole('button', { name: 'Activity' })
            .click();
    }

    /** Opens the two-factor page of the user with this email. */
    async openTwoFactorOf(email: string): Promise<void> {
        await this.page
            .getByRole('listitem')
            .filter({ hasText: email })
            .getByRole('button', { name: 'Two-factor' })
            .click();
    }

    async assertListed(email: string): Promise<void> {
        await expect(this.page.getByText(email).first()).toBeVisible();
    }
}
