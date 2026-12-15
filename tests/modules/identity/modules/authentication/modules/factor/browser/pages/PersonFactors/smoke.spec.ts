import { test } from '@playwright/test';
import { ADMIN, signInAsAdmin } from '../../../../../../../../../browser/support/session';
import { UsersPage } from '../../../../../../user/browser/pages/Users/UsersPage';
import { PersonFactorsPage } from './PersonFactorsPage';

test('the two-factor page of a person loads from the users page, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const users = await new UsersPage(page).visit();
    await users.openTwoFactorOf(ADMIN.email);
    const factors = new PersonFactorsPage(page);
    await factors.assertLoaded();
    await factors.assertShowsFactorsAndActivity();
    await factors.assertNoJavaScriptErrors();
});
