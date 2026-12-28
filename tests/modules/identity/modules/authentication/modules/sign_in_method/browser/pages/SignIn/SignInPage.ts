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

    /** After a failed send the email is still there and only the password is empty, and the page says why. */
    async assertKeptTheEmailAndEmptiedThePassword(email: string): Promise<void> {
        await expect(this.page.getByText('That email and password do not match.')).toBeVisible();
        await expect(this.field('Email')).toHaveValue(email);
        await expect(this.field('Password')).toHaveValue('');
    }

    /** The page speaks `language`: its heading is `heading`, its text is marked with the language and its direction is `direction`. */
    async assertSpokenIn(language: string, heading: string, direction: 'ltr' | 'rtl'): Promise<void> {
        await expect(this.page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
        await expect(this.page.locator(`[lang="${language}"]`).first()).toBeVisible();
        await expect(this.page.locator(`[dir="${direction}"]`).first()).toBeVisible();
    }

    async pressPasskey(): Promise<void> {
        await this.button('Sign in with a passkey').click();
    }

    /** While the browser's window has not answered the page says it waits and gives a plain Cancel, in place of the passkey button. */
    async assertWaitingForThePasskey(): Promise<void> {
        await expect(this.page.getByTestId('passkey-waiting')).toBeVisible();
        await expect(this.button('Sign in with a passkey')).toHaveCount(0);
    }

    async cancelThePasskey(): Promise<void> {
        await this.page.getByTestId('passkey-cancel').click();
    }

    /** After a Cancel: all the ways to sign in are back, and nothing is said in red, because a cancel is not an error. */
    async assertAllWaysAreBack(): Promise<void> {
        await expect(this.page.getByTestId('passkey-waiting')).toHaveCount(0);
        await expect(this.page.getByTestId('passkey-failed')).toHaveCount(0);
        await expect(this.button('Sign in with a passkey')).toBeVisible();
        await expect(this.field('Email')).toBeEditable();
        await expect(this.button('Sign in')).toBeVisible();
    }
}
