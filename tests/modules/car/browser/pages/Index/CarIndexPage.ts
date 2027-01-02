import { expect } from '@playwright/test';
import { PageObject } from '../../../../../browser/support/PageObject';

/** car/Index: the list of cars (domain-components/modules/car/pages/CarIndexPurePage). */
export class CarIndexPage extends PageObject {
    readonly landmark = 'Cars';
    readonly path = '/app/cars';

    async startNewCar(): Promise<void> {
        await this.button('Create car').click();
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
        await expect(this.button('Create car')).toBeVisible();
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

    /** From now on, every breach of the page's content policy is noted (call before the page is visited). */
    async watchThePolicy(): Promise<void> {
        await this.page.addInitScript(() => {
            const breaches: string[] = [];
            (window as unknown as { __breaches: string[] }).__breaches = breaches;
            document.addEventListener('securitypolicyviolation', (event) =>
                breaches.push(
                    `${event.violatedDirective}: ${event.blockedURI} (${event.sourceFile}:${event.lineNumber})`,
                ),
            );
        });
    }

    async assertNoPolicyBreach(): Promise<void> {
        const breaches = await this.page.evaluate(() => (window as unknown as { __breaches: string[] }).__breaches);
        expect(breaches).toEqual([]);
    }

    /** On a phone the list is rows with the search above, and no table: nothing is cut off and no Open button is squeezed to a letter. */
    async assertRowsAndNotATable(): Promise<void> {
        await expect(this.page.getByTestId('car-rows')).toBeVisible();
        await expect(this.page.getByRole('table')).toHaveCount(0);
        await expect(this.page.getByRole('textbox', { name: 'Search cars' })).toBeVisible();
        const rows = this.page.getByTestId('car-rows');
        const box = await rows.boundingBox();
        const window = this.page.viewportSize()!;
        expect(box!.x + box!.width, 'the rows fit the window').toBeLessThanOrEqual(window.width + 1);
    }

    /** A tap on a row opens the car. */
    async tapRow(name: string): Promise<void> {
        await this.page
            .getByTestId('car-rows')
            .getByRole('button', { name: new RegExp(name) })
            .click();
    }

    /** The page's main action is at the top right, on a wide screen and on a phone (`page-actions-placement.main`). */
    async assertMainActionAtTheTopRight(): Promise<void> {
        const box = await this.button('Create car').boundingBox();
        const window = this.page.viewportSize()!;
        expect(box!.x + box!.width, 'at the end side of the window').toBeGreaterThan(window.width - 40);
        // The header wraps: on a phone the action may drop under a long title, still in the header and above the list.
        expect(box!.y, 'in the page header, not under it').toBeLessThan(200);
    }
}
