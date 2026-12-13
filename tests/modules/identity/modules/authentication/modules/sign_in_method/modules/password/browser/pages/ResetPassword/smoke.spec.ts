import { test } from '@playwright/test';
import { ResetPasswordPage } from './ResetPasswordPage';

test('the reset-password page loads without JavaScript errors', async ({ page }) => {
    const reset = await new ResetPasswordPage(page).visit();
    await reset.assertNoJavaScriptErrors();
});
