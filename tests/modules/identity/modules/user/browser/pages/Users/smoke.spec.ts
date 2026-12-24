import { test } from '@playwright/test';
import { signInAsAdmin, ADMIN } from '../../../../../../../browser/support/session';
import { UsersPage } from './UsersPage';

test('the users page loads, listing the signed-in admin, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const users = await new UsersPage(page).visit();
    await users.assertListed(ADMIN.email);
    await users.assertShapeOfAnIndexPage();
    await users.assertNoJavaScriptErrors();
});

test('a search narrows the users, and a row’s menu opens the activity of that user', async ({ page }) => {
    await signInAsAdmin(page);
    const users = await new UsersPage(page).visit();
    await users.search(`${ADMIN.email} no such person`);
    await users.assertNotListed(ADMIN.email);
    await users.search(ADMIN.email);
    await users.assertListed(ADMIN.email);
    await users.openActivityOf(ADMIN.email);
    await users.assertActivityPageOpen();
});
