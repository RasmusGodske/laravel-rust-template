import { expect } from '@playwright/test';
import { ComponentObject } from '../../../../browser/support/ComponentObject';

/** The frame around every signed-in page (connected-components/modules/shell/components/AppFrame.vue): sidebar and user menu. */
export class AppFrame extends ComponentObject {
    /** Follows a sidebar entry by its label. */
    async openNavigation(label: string): Promise<void> {
        await this.page.getByRole('link', { name: label, exact: true }).first().click();
    }

    async assertNavigationHas(label: string): Promise<void> {
        await expect(this.page.getByRole('link', { name: label, exact: true }).first()).toBeVisible();
    }
}
