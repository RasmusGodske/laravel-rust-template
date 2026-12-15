import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../../../../../browser/support/PageObject';

/** device_key/Phones: the phones that can sign a person in with a key, and signing one out. */
export class PhonesPage extends PageObject {
    readonly landmark = 'Your phones';
    readonly path = '/app/settings/phones';

    /** The phone gets its record as the app does it: the signed-in browser asks the server for a key. */
    async addPhone(label: string): Promise<void> {
        const cookies = await this.page.context().cookies();
        const token = cookies.find((cookie) => cookie.name === 'XSRF-TOKEN')?.value ?? '';
        const response = await this.page.request.post('/mobile/app/device-key', {
            data: { label, platform: 'android' },
            headers: { 'X-XSRF-TOKEN': decodeURIComponent(token) },
        });
        expect(response.ok()).toBe(true);
    }

    async assertPhoneListed(label: string): Promise<void> {
        await expect(this.page.getByText(label).first()).toBeVisible();
    }
}
