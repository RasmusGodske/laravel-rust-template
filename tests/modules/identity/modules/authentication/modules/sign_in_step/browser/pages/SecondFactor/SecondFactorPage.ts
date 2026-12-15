import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../../../browser/support/PageObject';

/** sign_in_step/SecondFactor (domain-components/modules/identity/modules/authentication/modules/sign_in_step/modules/second_factor/pages/SecondFactorPurePage). */
export class SecondFactorPage extends PageObject {
    readonly landmark = "Verify it's you";
    readonly path = '/auth/second-factor';

    /** The page offers a way to set a factor up, for a person who has none. */
    async assertOffersSetUp(): Promise<void> {
        await expect(this.page.getByText('Set up an authenticator app')).toBeVisible();
    }
}
