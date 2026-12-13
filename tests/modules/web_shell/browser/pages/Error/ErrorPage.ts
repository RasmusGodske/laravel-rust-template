import { expect } from '@playwright/test';
import { PageObject } from '../../../../../browser/support/PageObject';

/** shell/Error: what any error status shows (connected-components/modules/web_shell/Error.vue). It has no heading, only its message. */
export class ErrorPage extends PageObject {
    readonly landmark = /\(\d{3}\)$/;
    readonly path = '/a-page-nobody-wrote';

    protected landmarkLocator() {
        return this.page.getByText(this.landmark);
    }

    async visit(path: string = this.path): Promise<this> {
        await this.page.goto(path);
        await this.assertLoaded();
        return this;
    }

    /** The browser notes the 404 of the page's own address in its console: that is the page being asked for, not a fault. */
    protected isExpected(text: string): boolean {
        return /Failed to load resource: the server responded with a status of 4\d\d/.test(text);
    }

    async assertStatus(status: number): Promise<void> {
        await expect(this.page.getByText(`(${status})`)).toBeVisible();
    }
}
