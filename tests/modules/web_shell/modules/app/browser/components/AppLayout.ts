import { expect } from '@playwright/test';
import { ComponentObject } from '../../../../../../browser/support/ComponentObject';

/** The frame around every signed-in page (connected-components/modules/web_shell/modules/app/components/AppLayout.vue): sidebar and the account menu. */
export class AppLayout extends ComponentObject {
    /** Follows a sidebar entry by its label. */
    async openNavigation(label: string): Promise<void> {
        await this.page.getByRole('link', { name: label, exact: true }).first().click();
    }

    async assertNavigationHas(label: string): Promise<void> {
        await expect(this.page.getByRole('link', { name: label, exact: true }).first()).toBeVisible();
    }

    /** The entry of the place the person is in is the one marked as current. */
    async assertNavigationCurrent(label: string): Promise<void> {
        const current = this.page.locator('[data-sidebar="sidebar"]').first().locator('[data-active="true"]');
        await expect(current).toHaveCount(1);
        await expect(current).toContainText(label);
    }

    async assertNavigationLacks(label: string): Promise<void> {
        await expect(this.page.getByRole('link', { name: label, exact: true })).toHaveCount(0);
    }

    async openPersonalSettings(): Promise<void> {
        // The account at the foot of the sidebar is one button that opens a menu.
        await this.page.getByRole('button', { name: 'Account', exact: true }).click();
        await this.page.getByRole('menuitem', { name: 'Personal settings', exact: true }).click();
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

    /** Folds the sidebar into the strip of icons. */
    async foldSidebar(): Promise<void> {
        await this.page.getByRole('button', { name: 'Toggle Sidebar' }).click();
    }

    /** In the strip of icons the account is the avatar alone, in the middle of the strip (once the sidebar has finished folding: it moves for a moment). */
    async assertAccountCentredInTheStrip(): Promise<void> {
        await expect
            .poll(
                async () => {
                    const button = (await this.page
                        .getByRole('button', { name: 'Account', exact: true })
                        .boundingBox())!;
                    const strip = (await this.page.locator('[data-sidebar="sidebar"]').first().boundingBox())!;
                    return Math.abs(button.x + button.width / 2 - (strip.x + strip.width / 2));
                },
                { timeout: 5000 },
            )
            .toBeLessThan(3);
    }

    /** Folded to the strip, every entry of the sidebar shows an icon: no entry is left as cut-off words. */
    async assertEveryEntryHasAnIconWhenFolded(): Promise<void> {
        const entries = this.page.locator('[data-sidebar="sidebar"]').first().locator('a[data-sidebar="menu-button"]');
        await expect(entries.first()).toBeVisible();
        const count = await entries.count();
        expect(count).toBeGreaterThan(1);
        for (let index = 0; index < count; index++) {
            await expect(entries.nth(index).locator('svg').first()).toBeVisible();
        }
    }
}
