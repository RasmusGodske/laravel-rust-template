import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../browser/support/session';
import { ServiceAccountsPage } from '../ServiceAccounts/ServiceAccountsPage';
import { ServiceAccountNewPage } from './ServiceAccountNewPage';

test('the page that makes a service account loads without JavaScript errors, and the trail leads back', async ({
    page,
}) => {
    await signInAsAdmin(page);
    const form = await new ServiceAccountNewPage(page).visit();
    await form.assertNoBackButton();
    await form.assertNoJavaScriptErrors();
    await form.goBackByTheTrail();
    await new ServiceAccountsPage(page).assertLoaded();
});
