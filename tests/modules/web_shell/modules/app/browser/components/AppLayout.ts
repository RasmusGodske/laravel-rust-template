import { expect } from '@playwright/test';
import { ComponentObject } from '../../../../../../browser/support/ComponentObject';

/** The frame around every signed-in page (connected-components/modules/web_shell/modules/app/components/AppLayout.vue): sidebar and user menu. */
export class AppLayout extends ComponentObject {
    /** Follows a sidebar entry by its label. */
    async openNavigation(label: string): Promise<void> {
        await this.page.getByRole('link', { name: label, exact: true }).first().click();
    }

    async assertNavigationHas(label: string): Promise<void> {
        await expect(this.page.getByRole('link', { name: label, exact: true }).first()).toBeVisible();
    }

    async openPersonalSettings(): Promise<void> {
        await this.page.getByRole('link', { name: 'Personal settings', exact: true }).click();
    }

    /**
     * Writes a mark on the layout's own element. A layout that stays across navigation (Inertia layout props) keeps the
     * mark; one that is drawn again with every page loses it.
     */
    async markLayout(): Promise<void> {
        await this.page
            .getByRole('navigation')
            .first()
            .evaluate((element) => element.setAttribute('data-mark', 'kept'));
    }

    async assertLayoutWasKept(): Promise<void> {
        await expect(this.page.getByRole('navigation').first()).toHaveAttribute('data-mark', 'kept');
    }
}
