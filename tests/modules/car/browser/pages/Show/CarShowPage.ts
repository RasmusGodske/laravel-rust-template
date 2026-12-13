import { expect } from '@playwright/test';
import { PageObject } from '../../../../../browser/support/PageObject';

/** car/Show: one car (domain-components/modules/car/pages/CarShowPurePage). It has no fixed path: a car's id is in it. */
export class CarShowPage extends PageObject {
    readonly landmark: string | RegExp;
    readonly path = '/app/cars';

    constructor(page: import('@playwright/test').Page, carName: string) {
        super(page);
        this.landmark = carName;
    }

    async assertDescribedAs(description: string): Promise<void> {
        await expect(this.page.getByText(description)).toBeVisible();
    }

    async edit(): Promise<void> {
        await this.button('Edit').click();
    }

    async assertIsCarPage(): Promise<void> {
        await this.assertPath(/\/app\/cars\/[0-9a-f-]{36}$/);
        await this.assertLoaded();
    }
}
