import { expect } from '@playwright/test';
import { PageObject } from '../../../../../browser/support/PageObject';

/** car/Form: making a car (from the list) and changing one (from the car) is a dialog over the page (domain-components/modules/car/components/CarFormDialog). */
export class CarFormPage extends PageObject {
    readonly landmark = /^(Create|Edit) car$/;
    readonly path = '/app/cars';

    private dialog() {
        return this.page.getByRole('dialog');
    }

    /** The dialog is open, with its title. */
    override async assertLoaded(): Promise<void> {
        await expect(this.dialog()).toBeVisible();
        await expect(this.dialog().getByRole('heading', { name: this.landmark })).toBeVisible();
    }

    async fill(car: { name: string; make: string; modelYear: number }): Promise<void> {
        await this.dialog().getByLabel(/^Name/).fill(car.name);
        await this.dialog().getByLabel(/^Make/).fill(car.make);
        await this.dialog()
            .getByLabel(/^Model year/)
            .fill(String(car.modelYear));
    }

    /** A model year typed as text, as a person can type it. */
    async fillModelYear(text: string): Promise<void> {
        await this.dialog()
            .getByLabel(/^Model year/)
            .fill(text);
    }

    async save(): Promise<void> {
        await this.dialog()
            .getByRole('button', { name: /^(Save|Create car)$/ })
            .click();
    }

    /** What the server refused is said at the field, and the dialog stays open. */
    async assertRefusedAtAField(): Promise<void> {
        // The server's message sits under the field, in the field's own error text (not the label, which also says "Model year").
        await expect(this.dialog().getByRole('alert').first()).toBeVisible();
        await expect(this.dialog()).toBeVisible();
    }

    /** A refusal leaves the person where they were: the dialog is over the cars list, and no car page was opened. */
    async assertStillOverTheList(): Promise<void> {
        await expect(this.page).toHaveURL(/\/app\/cars$/);
    }

    /** On a phone the dialog fills the screen (`form-placement.small@phone`). */
    async assertFillsTheScreen(): Promise<void> {
        const box = await this.dialog().boundingBox();
        const window = this.page.viewportSize()!;
        expect(box!.width, 'the dialog is as wide as the window').toBeGreaterThanOrEqual(window.width - 2);
        expect(box!.height, 'the dialog is as high as the window').toBeGreaterThanOrEqual(window.height - 2);
    }

    /** The dialog has a Cancel beside the button that finishes, and it closes the dialog. */
    async cancel(): Promise<void> {
        await this.dialog().getByRole('button', { name: 'Cancel' }).click();
        await expect(this.dialog()).toHaveCount(0);
    }

    /** Cancel, then open the dialog anew from the list: it is empty, and what the server refused last time is not shown again. */
    async assertReopensWithoutTheRefusal(openAgain: () => Promise<void>): Promise<void> {
        await this.cancel();
        await openAgain();
        await expect(this.dialog().getByLabel(/^Name/)).toHaveValue('');
        await expect(this.dialog().getByRole('alert')).toHaveCount(0);
    }
}
