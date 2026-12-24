import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../browser/support/session';
import { unique } from '../../../../../../../browser/support/names';
import { UsersPage } from '../Users/UsersPage';
import { UserInvitePage } from './UserInvitePage';

test('the page that invites a user loads, invites one and lists them, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const users = await new UsersPage(page).visit();
    await users.startInvite();
    const invite = new UserInvitePage(page);
    await invite.assertLoaded();
    await invite.assertNoBackButton();
    await invite.assertNoJavaScriptErrors();
    const email = `${unique('invited').replace(/\W+/g, '-')}@example.com`;
    await invite.invite({ name: 'Invited Person', email });
    await users.assertLoaded();
    await users.assertListed(email);
});

test('the trail leads back from the invitation to the list', async ({ page }) => {
    await signInAsAdmin(page);
    const invite = await new UserInvitePage(page).visit();
    await invite.goBackByTheTrail();
    await new UsersPage(page).assertLoaded();
});
