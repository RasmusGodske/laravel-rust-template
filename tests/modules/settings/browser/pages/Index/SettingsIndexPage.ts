import { expect } from '@playwright/test';
import { PageObject } from '../../../../../browser/support/PageObject';

/** settings/Index: the page of cards (domain-components/modules/settings/pages/SettingsIndexPurePage). */
export class SettingsIndexPage extends PageObject {
    readonly landmark = 'Settings';
    readonly path = '/app/settings';

    async assertHasCard(title: string): Promise<void> {
        await expect(this.page.getByRole('link', { name: new RegExp(title) })).toBeVisible();
    }

    async openCard(title: string): Promise<void> {
        await this.page.getByRole('link', { name: new RegExp(title) }).click();
    }

    /** The name reads once and there is no back button: the page is reached from the sidebar, and holds no trail. */
    async assertShapeOfAnIndexPage(): Promise<void> {
        await expect(this.page.getByRole('heading', { level: 1, name: 'Settings' })).toHaveCount(1);
        await expect(this.page.locator('[data-testid="app-layout--breadcrumb-trail"]')).toHaveCount(0);
        await expect(this.page.getByRole('button', { name: /back/i })).toHaveCount(0);
    }
}
