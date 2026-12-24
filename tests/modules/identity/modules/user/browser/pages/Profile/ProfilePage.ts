import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';

/** user/Profile: personal settings. */
export class ProfilePage extends PageObject {
    readonly landmark = 'Personal settings';
    readonly path = '/app/settings/profile';

    async rename(name: string): Promise<void> {
        await this.field('Name').fill(name);
        // Wait for the server's answer, so a second save cannot be taken for the first.
        const saved = this.page.waitForResponse((response) => response.request().method() === 'PUT');
        await this.button('Save').click();
        await saved;
    }

    /** The name field holds the name, and the server has said it saved it. */
    async assertSavedAs(name: string): Promise<void> {
        await expect(this.page.getByText('Saved.')).toBeVisible();
        await expect(this.field('Name')).toHaveValue(name);
    }
}
