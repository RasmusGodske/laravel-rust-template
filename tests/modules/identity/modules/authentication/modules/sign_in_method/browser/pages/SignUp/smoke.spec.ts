import { test } from '@playwright/test';
import { SignUpPage } from './SignUpPage';

test('the sign-up page loads without JavaScript errors', async ({ page }) => {
    const signUp = await new SignUpPage(page).visit();
    await signUp.assertNoJavaScriptErrors();
});
