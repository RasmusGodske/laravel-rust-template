import { test } from '@playwright/test';
import { ErrorPage } from './ErrorPage';

test('the error page shows for a page that does not exist, without JavaScript errors', async ({ page }) => {
    const error = await new ErrorPage(page).visit();
    await error.assertStatus(404);
    await error.assertNoJavaScriptErrors();
});
