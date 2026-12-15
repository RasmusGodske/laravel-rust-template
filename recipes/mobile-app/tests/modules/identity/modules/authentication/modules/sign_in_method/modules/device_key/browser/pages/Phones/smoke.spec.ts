import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../../../../../browser/support/session';
import { unique } from '../../../../../../../../../../../browser/support/names';
import { PhonesPage } from './PhonesPage';

test('the phones page loads, with a phone the test made, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const phones = new PhonesPage(page);
    const label = unique('Smoke phone');
    await phones.addPhone(label);
    await phones.visit();
    await phones.assertPhoneListed(label);
    await phones.assertNoJavaScriptErrors();
});
