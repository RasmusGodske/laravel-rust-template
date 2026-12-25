import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../../../browser/support/PageObject';

/** identity/authentication/sign_in_setting/Show: the sign-in settings (domain-components/modules/identity/modules/authentication/modules/sign_in_setting/pages/SignInSettingShowPurePage). */
export class SignInSettingShowPage extends PageObject {
    readonly landmark = 'Sign-in';
    readonly path = '/app/settings/sign-in';

    async tick(method: string): Promise<void> {
        await this.page.getByLabel(method, { exact: true }).check();
    }

    async untick(method: string): Promise<void> {
        await this.page.getByLabel(method, { exact: true }).uncheck();
    }

    /** A method that is on by its own rule (OpenID Connect: a provider is active) is not a box to tick. */
    async assertNotATickBox(method: string): Promise<void> {
        await expect(this.page.getByLabel(method, { exact: true })).toHaveCount(0);
    }

    /** What the page says of a method that is on by its own rule: whether it is on. */
    async assertMethodSays(text: string | RegExp): Promise<void> {
        await expect(this.page.getByText(text)).toBeVisible();
    }

    /** A method that is on by its own rule always has its page offered, so that is where it is turned on. */
    async assertPageOfMethodOffered(name: string, offered: boolean): Promise<void> {
        await expect(this.page.getByRole('link', { name: new RegExp(name) })).toHaveCount(offered ? 1 : 0);
    }

    async openPageOfMethod(name: string): Promise<void> {
        await this.page.getByRole('link', { name: new RegExp(name) }).click();
    }

    /** The trail above the page starts at Settings, and there is no back button. */
    async assertTrailFromSettings(): Promise<void> {
        await expect(
            this.page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Settings' }),
        ).toBeVisible();
        await expect(this.page.getByRole('button', { name: /back/i })).toHaveCount(0);
    }
}
