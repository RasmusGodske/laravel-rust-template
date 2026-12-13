import { expect } from '@playwright/test';
import { ComponentObject } from '../../../../../../browser/support/ComponentObject';

/** The frame around every administration page (connected-components/modules/web_shell/modules/admin/components/AdminLayout.vue). */
export class AdminLayout extends ComponentObject {
    async openNavigation(label: string): Promise<void> {
        await this.page.getByRole('link', { name: label, exact: true }).first().click();
    }

    async assertNavigationHas(label: string): Promise<void> {
        await expect(this.page.getByRole('link', { name: label, exact: true }).first()).toBeVisible();
    }
}
