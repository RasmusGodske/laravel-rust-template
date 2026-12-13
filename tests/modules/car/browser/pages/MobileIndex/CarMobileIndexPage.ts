import { expect } from '@playwright/test';
import { PageObject } from '../../../../../browser/support/PageObject';

/** car/MobileIndex: the list of cars on a phone (domain-components/modules/car/pages/CarMobileIndexPurePage). */
export class CarMobileIndexPage extends PageObject {
    readonly landmark = 'Cars';
    readonly path = '/mobile/app/cars';

    async assertListed(name: string, description: string): Promise<void> {
        const row = this.page.getByRole('listitem').filter({ hasText: name });
        await expect(row).toContainText(description);
    }
}
