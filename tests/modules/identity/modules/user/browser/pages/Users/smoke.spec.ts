import { test } from '@playwright/test';
import { signInAsAdmin, ADMIN } from '../../../../../../../browser/support/session';
import { unique } from '../../../../../../../browser/support/names';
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

test('erasing a person asks first, and nothing goes until the second press', async ({ page }) => {
    await signInAsAdmin(page);
    const users = await new UsersPage(page).visit();
    const email = `${unique('erased').replace(/\W+/g, '-')}@example.com`;
    await users.invite({ name: 'Person To Erase', email });
    await users.assertListed(email);
    await users.startErasing(email, 'Person To Erase');
    await users.keepThem();
    await users.assertListed(email);
    await users.startErasing(email);
    await users.eraseForGood();
    await users.assertErased(email);
});

test('a refused invitation is shown at its field, and is gone when the dialog is opened anew', async ({ page }) => {
    await signInAsAdmin(page);
    const users = await new UsersPage(page).visit();
    await users.inviteRefusedAtAField({ name: '', email: 'someone@example.com' });
    await users.assertReopensEmptyAndWithoutTheRefusal();
});
