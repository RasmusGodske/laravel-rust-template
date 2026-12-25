import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';
import { ServiceAccountNewPage } from '../ServiceAccountNew/ServiceAccountNewPage';

/** identity/service_account/ServiceAccounts: principals for machines (domain-components/modules/identity/modules/service_account/pages/ServiceAccountsPurePage). */
export class ServiceAccountsPage extends PageObject {
    readonly landmark = 'Service accounts';
    readonly path = '/app/settings/service-accounts';

    /** Makes one the way a person does: "Create service account" leads to a page of its own, which makes it. */
    async create(name: string): Promise<void> {
        await this.button('Create service account').click();
        const form = new ServiceAccountNewPage(this.page);
        await form.assertLoaded();
        await form.create(name);
        await this.assertLoaded();
    }

    private row(name: string) {
        return this.page.getByRole('row').filter({ hasText: name });
    }

    async makeATokenFor(name: string): Promise<void> {
        await this.row(name).getByRole('button', { name: 'Actions' }).click();
        await this.page.getByRole('menuitem', { name: 'Create token' }).click();
    }

    async assertListed(name: string): Promise<void> {
        await expect(this.row(name)).toBeVisible();
    }

    async assertTokenShownOnce(): Promise<void> {
        await expect(this.page.getByText('Copy this token now, it is shown once:')).toBeVisible();
    }

    /** A table in a panel with its count at the foot, the name once, and no back button and no form on the list. */
    async assertShapeOfAnIndexPage(): Promise<void> {
        await expect(this.page.getByRole('columnheader', { name: 'Status' })).toBeVisible();
        await expect(this.page.getByText(/^\d+ service accounts?$/)).toBeVisible();
        await expect(this.page.getByRole('heading', { level: 1, name: 'Service accounts' })).toHaveCount(1);
        // The trail above the page starts at Settings, where its card is.
        await expect(
            this.page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Settings' }),
        ).toBeVisible();
        await expect(this.page.getByRole('button', { name: /back/i })).toHaveCount(0);
        await expect(this.page.getByLabel('Name', { exact: true })).toHaveCount(0);
    }
}
