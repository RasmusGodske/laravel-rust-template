import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../browser/support/session';
import { ProfilePage } from './ProfilePage';

test('the profile page loads without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const profile = await new ProfilePage(page).visit();
    await profile.assertNoJavaScriptErrors();
});

test('saving the name is answered by a toast in the corner, not a banner in the page', async ({ page }) => {
    await signInAsAdmin(page);
    const profile = await new ProfilePage(page).visit();
    const original = await profile.currentName();
    try {
        await profile.rename(`${original} Toast`);
        await profile.assertSavedInAToast();
        await profile.rename(`${original} Toast`);
        await profile.assertSavedTwice();
    } finally {
        await profile.rename(original);
    }
});

test('a name the server refuses is said at the field, not saved and not answered by a toast', async ({ page }) => {
    await signInAsAdmin(page);
    const profile = await new ProfilePage(page).visit();
    await profile.rename('');
    await profile.assertRefusedAtTheNameField();
});

for (const [screen, viewport] of [
    ['a desktop', { width: 1280, height: 800 }],
    ['a phone', { width: 390, height: 844 }],
] as const) {
    test.describe(`on ${screen}`, () => {
        test.use({ viewport });

        test('the page names itself once', async ({ page }) => {
            await signInAsAdmin(page);
            const profile = await new ProfilePage(page).visit();
            await profile.assertNamedOnce();
        });

        test('the toast is in the window’s corner and does not cover the Save button', async ({ page }) => {
            await signInAsAdmin(page);
            const profile = await new ProfilePage(page).visit();
            const original = await profile.currentName();
            try {
                await profile.rename(`${original} Corner`);
                await profile.assertToastClearOfTheControls();
            } finally {
                await profile.rename(original);
            }
        });
    });
}
