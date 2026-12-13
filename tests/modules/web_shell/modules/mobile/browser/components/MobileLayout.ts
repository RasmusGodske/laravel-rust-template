import { expect } from '@playwright/test';
import { ComponentObject } from '../../../../../../browser/support/ComponentObject';

/** The frame around the phone's pages (connected-components/modules/web_shell/modules/mobile/components/MobileLayout.vue): title bar and tab bar. */
export class MobileLayout extends ComponentObject {
    async assertTab(label: string): Promise<void> {
        await expect(this.page.getByRole('navigation').getByRole('link', { name: label, exact: true })).toBeVisible();
    }

    async assertNoTabs(): Promise<void> {
        await expect(this.page.getByRole('navigation')).toHaveCount(0);
    }

    async signOut(): Promise<void> {
        await this.page.getByRole('button', { name: 'Sign out', exact: true }).click();
    }
}
