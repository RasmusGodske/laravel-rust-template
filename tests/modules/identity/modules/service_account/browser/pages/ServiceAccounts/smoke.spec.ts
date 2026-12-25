import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../browser/support/session';
import { unique } from '../../../../../../../browser/support/names';
import { ServiceAccountsPage } from './ServiceAccountsPage';

test('the service-accounts page loads, with an account the test made, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const accounts = await new ServiceAccountsPage(page).visit();
    await accounts.assertCreateCanBeCancelled();
    const name = unique('Smoke account');
    await accounts.create(name);
    await accounts.assertListed(name);
    await accounts.assertShapeOfAnIndexPage();
    await accounts.assertNoJavaScriptErrors();
});

test('a row’s menu makes a token, whose secret is shown once', async ({ page }) => {
    await signInAsAdmin(page);
    const accounts = await new ServiceAccountsPage(page).visit();
    const name = unique('Token account');
    await accounts.create(name);
    await accounts.makeATokenFor(name);
    await accounts.assertTokenShownOnce();
});

test('a refused name is shown at its field, and is gone when the dialog is opened anew', async ({ page }) => {
    await signInAsAdmin(page);
    const accounts = await new ServiceAccountsPage(page).visit();
    await accounts.assertRefusedAtTheNameAndGoneWhenReopened();
});
