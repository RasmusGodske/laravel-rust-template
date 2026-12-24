import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../../../browser/support/PageObject';

/** factor/PersonFactors (domain-components/modules/identity/modules/authentication/modules/factor/pages/PersonFactorsPurePage): an admin reads one person's factors. */
export class PersonFactorsPage extends PageObject {
    readonly landmark = 'Two-factor';
    /** The page has an id in its path: it is reached from the users page. */
    readonly path = '/app/settings/users';

    async assertShowsFactorsAndActivity(): Promise<void> {
        await expect(this.page.getByRole('heading', { name: 'Factors' })).toBeVisible();
        await expect(this.page.getByRole('heading', { name: 'Recent security activity' })).toBeVisible();
    }
}
