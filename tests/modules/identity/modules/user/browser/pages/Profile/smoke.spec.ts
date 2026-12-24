import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../browser/support/session';
import { unique } from '../../../../../../../browser/support/names';
import { ProfilePage } from './ProfilePage';

test('the profile page loads without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const profile = await new ProfilePage(page).visit();
    await profile.assertNoJavaScriptErrors();
});

test('saving a new name answers on the page: the name stays and the server says it was saved', async ({ page }) => {
    await signInAsAdmin(page);
    const profile = await new ProfilePage(page).visit();
    const name = unique('Admin');
    try {
        await profile.rename(name);
        await profile.assertSavedAs(name);
    } finally {
        // The seeded admin is every browser test's signed-in person: the name goes back.
        await profile.rename('Dev Admin');
        await profile.assertSavedAs('Dev Admin');
    }
});
