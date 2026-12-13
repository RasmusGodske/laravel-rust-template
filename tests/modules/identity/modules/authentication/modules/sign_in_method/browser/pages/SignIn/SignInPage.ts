import { expect } from '@playwright/test';
import { PageObject } from '../../../../../../../../../browser/support/PageObject';

/** authentication/SignIn (domain-components/modules/identity/modules/authentication/modules/sign_in_method/pages/SignInPurePage). */
export class SignInPage extends PageObject {
    readonly landmark = 'Sign in';
    readonly path = '/auth/sign-in';

    async signIn(email: string, password: string): Promise<void> {
        await this.field('Email').fill(email);
        await this.field('Password').fill(password);
        await this.button('Sign in').click();
    }

    async assertStillHere(): Promise<void> {
        await this.assertPath(/\/auth\/sign-in/);
        await expect(this.landmarkLocator()).toBeVisible();
    }
}
