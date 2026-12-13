import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../browser/support/session';
import { CarFormPage } from './CarFormPage';

test('the car form loads without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const form = await new CarFormPage(page).visit();
    await form.assertNoJavaScriptErrors();
});
