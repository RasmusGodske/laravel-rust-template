import { test } from '@playwright/test';
import { ADMIN } from '../../../../../../../../../browser/support/session';
import { SignInPage } from '../../../../sign_in_method/browser/pages/SignIn/SignInPage';
import { SecondFactorPage } from './SecondFactorPage';

// The step only shows when the app requires a second factor for the admin: start it with AUTH_SECOND_FACTOR=admins.
test.skip(process.env.AUTH_SECOND_FACTOR !== 'admins', 'needs the app started with AUTH_SECOND_FACTOR=admins');

test('an admin with no factor is asked to set one up, without JavaScript errors', async ({ page }) => {
    const signIn = await new SignInPage(page).visit();
    await signIn.signIn(ADMIN.email, ADMIN.password);
    const step = new SecondFactorPage(page);
    await step.assertLoaded();
    await step.assertOffersSetUp();
    await step.assertNoJavaScriptErrors();
});
