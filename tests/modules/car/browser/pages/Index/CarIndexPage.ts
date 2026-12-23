import { expect } from '@playwright/test';
import { PageObject } from '../../../../../browser/support/PageObject';

/** car/Index: the list of cars (domain-components/modules/car/pages/CarIndexPurePage). */
export class CarIndexPage extends PageObject {
    readonly landmark = 'Cars';
    readonly path = '/app/cars';

    async startNewCar(): Promise<void> {
        await this.button('New car').click();
    }

    /** The page is a list page: its name reads once (the frame's heading, not the top bar too), and it has no form open and no way back but the trail. */
    async assertShapeOfAnIndexPage(): Promise<void> {
        await expect(this.page.getByRole('heading', { level: 1, name: 'Cars' })).toHaveCount(1);
        await expect(this.page.getByText('Cars', { exact: true })).toHaveCount(2); // the sidebar's entry and the heading
        await expect(this.page.getByRole('textbox', { name: 'Name' })).toHaveCount(0);
        await expect(this.page.getByRole('button', { name: /^(back|cancel)$/i })).toHaveCount(0);
        await expect(this.page.getByRole('textbox', { name: 'Search cars' })).toBeVisible();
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

    /** Opens a car from its row's menu (the same page a click on the row opens). */
    async openFromMenu(name: string): Promise<void> {
        await this.row(name).getByRole('button', { name: 'Actions' }).click();
        await this.page.getByRole('menuitem', { name: 'Open' }).click();
    }

    async open(name: string): Promise<void> {
        await this.row(name).click();
    }
}
