import type { Page } from '@playwright/test';
import { SignInPage } from '../../modules/identity/modules/authentication/modules/sign_in_method/browser/pages/SignIn/SignInPage';

/** The one login the seed creates, for a test that needs a person signed in. */
export const ADMIN = { email: 'admin@example.com', password: process.env.DEV_PASSWORD ?? 'dev-password-1234' };

/** Signs in through the sign-in page, as a person does, and returns once the app shows. */
export async function signInAsAdmin(page: Page): Promise<void> {
    const signIn = await new SignInPage(page).visit();
    await signIn.signIn(ADMIN.email, ADMIN.password);
    await signIn.assertPath(/\/app/);
}

/** The other login the seed creates: an ordinary person, who is no administrator. */
export const ORDINARY = { email: 'user@example.com', password: ADMIN.password };

export async function signInAsOrdinaryUser(page: Page): Promise<void> {
    const signIn = await new SignInPage(page).visit();
    await signIn.signIn(ORDINARY.email, ORDINARY.password);
    await signIn.assertPath(/\/app/);
}
