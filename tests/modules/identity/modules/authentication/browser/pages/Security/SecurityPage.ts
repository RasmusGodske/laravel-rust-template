import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';

/** authentication/Security (Sign-in and security): how someone signs in, their factors, where they are signed in, their connected apps and their API tokens. */
export class SecurityPage extends PageObject {
    readonly landmark = 'Sign-in and security';
    readonly path = '/app/settings/security';

    /** The page of one job (`tokens`, `sessions`, ...), reached from the card that names it. */
    async openSection(section: string): Promise<void> {
        await this.page.goto(`${this.path}/${section}`);
        await expect(this.page.getByRole('heading', { level: 1 })).toBeVisible();
    }

    async makeToken(name: string, days = 30): Promise<void> {
        await this.button('Create API token').first().click();
        const dialog = this.page.getByRole('dialog');
        await dialog.getByLabel('Token name').fill(name);
        await dialog.getByLabel('Days it lasts').fill(String(days));
        await dialog.getByRole('button', { name: 'Create API token' }).click();
    }

    async assertTokenListed(name: string): Promise<void> {
        await expect(this.page.getByText(name).first()).toBeVisible();
    }
}
