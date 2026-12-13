import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../browser/support/session';
import { unique } from '../../../../../../../browser/support/names';
import { ServiceAccountsPage } from './ServiceAccountsPage';

test('the service-accounts page loads, with an account the test made, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const accounts = await new ServiceAccountsPage(page).visit();
    const name = unique('Smoke account');
    await accounts.create(name);
    await accounts.assertListed(name);
    await accounts.assertNoJavaScriptErrors();
});
