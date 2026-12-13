import { test } from '@playwright/test';
import { MobileSignInPage } from './MobileSignInPage';

test.use({ viewport: { width: 390, height: 844 } });

test('the phone sign-in page loads without JavaScript errors', async ({ page }) => {
    const signIn = await new MobileSignInPage(page).visit();
    await signIn.assertNoJavaScriptErrors();
});
