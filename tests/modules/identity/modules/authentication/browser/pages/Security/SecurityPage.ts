import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';

/** authentication/Security (Sign-in and security): how someone signs in, their factors, where they are signed in, their connected apps and their API tokens. */
export class SecurityPage extends PageObject {
    readonly landmark = 'Sign-in and security';
    readonly path = '/app/settings/security';

    async makeToken(name: string, days = 30): Promise<void> {
        await this.field('Token name').fill(name);
        await this.field('Days it lasts').fill(String(days));
        await this.button('Make a token').click();
    }

    async assertTokenListed(name: string): Promise<void> {
        await expect(this.page.getByText(name).first()).toBeVisible();
    }
}
