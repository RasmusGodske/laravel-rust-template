import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../browser/support/session';
import { unique } from '../../../../../../../browser/support/names';
import { SecurityPage } from './SecurityPage';

test('the security page loads, with a token the test made, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const security = await new SecurityPage(page).visit();
    await security.openSection('tokens');
    const name = unique('Smoke token');
    await security.makeToken(name);
    await security.assertTokenListed(name);
    await security.assertNoJavaScriptErrors();
});
