import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';

/** identity/service_account/ServiceAccountNew: the page that makes a service account (domain-components/modules/identity/modules/service_account/pages/ServiceAccountNewPurePage). */
export class ServiceAccountNewPage extends PageObject {
    readonly landmark = 'Create service account';
    readonly path = '/app/settings/service-accounts/create';

    async create(name: string): Promise<void> {
        await this.field('Name').fill(name);
        await this.button('Create').click();
    }

    /** The trail above the page is the way back: no back button and no cancel of its own. */
    async assertNoBackButton(): Promise<void> {
        await expect(this.page.getByRole('button', { name: /back|cancel/i })).toHaveCount(0);
        await expect(
            this.page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Service accounts' }),
        ).toBeVisible();
    }

    async goBackByTheTrail(): Promise<void> {
        await this.page
            .getByRole('navigation', { name: 'Breadcrumb' })
            .getByRole('link', { name: 'Service accounts' })
            .click();
    }
}
