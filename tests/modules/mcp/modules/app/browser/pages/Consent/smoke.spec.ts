import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../browser/support/session';
import { unique } from '../../../../../../../browser/support/names';
import { ConsentPage } from './ConsentPage';

test('the consent page loads, for a client the test registered, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const clientName = unique('Smoke client');
    const consent = await ConsentPage.openFor(page, clientName);
    await consent.assertAsksOnBehalfOf(clientName);
    await consent.assertNoJavaScriptErrors();
});
