import { PageObject } from '../../../../../../../browser/support/PageObject';

/** user/Profile: personal settings. */
export class ProfilePage extends PageObject {
    readonly landmark = 'Personal settings';
    readonly path = '/app/settings/profile';

    async rename(name: string): Promise<void> {
        await this.field('Name').fill(name);
        await this.button('Save').click();
    }
}
