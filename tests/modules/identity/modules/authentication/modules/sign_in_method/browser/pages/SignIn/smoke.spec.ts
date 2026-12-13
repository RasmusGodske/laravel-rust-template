import { test } from '@playwright/test';
import { SignInPage } from './SignInPage';

test('the sign-in page loads without JavaScript errors', async ({ page }) => {
    const signIn = await new SignInPage(page).visit();
    await signIn.assertNoJavaScriptErrors();
});
