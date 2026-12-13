import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../browser/support/session';
import { ProfilePage } from './ProfilePage';

test('the profile page loads without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const profile = await new ProfilePage(page).visit();
    await profile.assertNoJavaScriptErrors();
});
