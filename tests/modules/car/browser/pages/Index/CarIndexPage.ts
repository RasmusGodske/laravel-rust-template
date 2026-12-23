import { expect } from '@playwright/test';
import { PageObject } from '../../../../../browser/support/PageObject';

/** car/Index: the list of cars (domain-components/modules/car/pages/CarIndexPurePage). */
export class CarIndexPage extends PageObject {
    readonly landmark = 'Cars';
    readonly path = '/app/cars';

    async startNewCar(): Promise<void> {
        await this.button('New car').click();
    }

    async assertCanAddCar(): Promise<void> {
        await expect(this.button('New car')).toBeVisible();
    }

    /** One row of the list, by the car's name. */
    private row(name: string) {
        return this.page.getByRole('row').filter({ hasText: name });
    }

    async assertListed(name: string, make: string, modelYear: number): Promise<void> {
        await expect(this.row(name)).toContainText(make);
        await expect(this.row(name)).toContainText(String(modelYear));
    }

    async open(name: string): Promise<void> {
        await this.row(name).click();
    }
}
