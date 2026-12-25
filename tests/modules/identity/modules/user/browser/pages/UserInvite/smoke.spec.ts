import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../browser/support/session';
import { unique } from '../../../../../../../browser/support/names';
import { UsersPage } from '../Users/UsersPage';
import { UserInvitePage } from './UserInvitePage';

test('a person is invited in a dialog over the list, which has a Cancel, and is listed after, without JavaScript errors', async ({
    page,
}) => {
    await signInAsAdmin(page);
    const users = await new UsersPage(page).visit();
    await users.assertInviteCanBeCancelled();
    const email = `${unique('invited').replace(/\W+/g, '-')}@example.com`;
    await users.invite({ name: 'Invited Person', email });
    await users.assertListed(email);
    await users.assertNoJavaScriptErrors();
});

test('the page that invites a user, still reachable by its address, loads without JavaScript errors', async ({
    page,
}) => {
    await signInAsAdmin(page);
    const invite = await new UserInvitePage(page).visit();
    await invite.assertNoBackButton();
    await invite.assertNoJavaScriptErrors();
});

test('the trail leads back from the invitation to the list', async ({ page }) => {
    await signInAsAdmin(page);
    const invite = await new UserInvitePage(page).visit();
    await invite.goBackByTheTrail();
    await new UsersPage(page).assertLoaded();
});
