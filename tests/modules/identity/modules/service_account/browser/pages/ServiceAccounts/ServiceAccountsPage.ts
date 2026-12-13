import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../browser/support/PageObject';

/** actor_management/ServiceAccounts: principals for machines. */
export class ServiceAccountsPage extends PageObject {
    readonly landmark = 'Service accounts';
    readonly path = '/adm/service-accounts';

    async create(name: string): Promise<void> {
        await this.field('New service account').fill(name);
        await this.button('Create').click();
    }

    async assertListed(name: string): Promise<void> {
        await expect(this.page.getByText(name).first()).toBeVisible();
    }
}
