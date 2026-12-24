import { PageObject } from '../../../../../browser/support/PageObject';

/** car/Form: new car and edit car share it (domain-components/modules/car/pages/CarFormPurePage). */
export class CarFormPage extends PageObject {
    readonly landmark = /^(Create|Edit) car$/;
    readonly path = '/app/cars/create';

    async fill(car: { name: string; make: string; modelYear: number }): Promise<void> {
        await this.field('Name').fill(car.name);
        await this.field('Make').fill(car.make);
        await this.field('Model year').fill(String(car.modelYear));
    }

    async save(): Promise<void> {
        await this.button(/^(Save|Create car)$/).click();
    }
}
