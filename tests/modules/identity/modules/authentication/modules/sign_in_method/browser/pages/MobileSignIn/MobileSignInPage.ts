import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../../../browser/support/PageObject';

/** sign_in_method/MobileSignIn (domain-components/modules/identity/modules/authentication/modules/sign_in_method/pages/MobileSignInPurePage). */
export class MobileSignInPage extends PageObject {
    readonly landmark = 'Sign in';
    readonly path = '/mobile/auth/sign-in';

    async signIn(email: string, password: string): Promise<void> {
        await this.field('Email').fill(email);
        await this.field('Password').fill(password);
        await this.button('Sign in').click();
    }

    async assertStillHere(): Promise<void> {
        await this.assertPath(/\/mobile\/auth\/sign-in/);
        await expect(this.landmarkLocator()).toBeVisible();
    }
}
