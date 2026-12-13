import { test } from '@playwright/test';
import { signInAsAdmin, ADMIN } from '../../../../../../../browser/support/session';
import { UsersPage } from './UsersPage';

test('the users page loads, listing the signed-in admin, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const users = await new UsersPage(page).visit();
    await users.assertListed(ADMIN.email);
    await users.assertNoJavaScriptErrors();
});
