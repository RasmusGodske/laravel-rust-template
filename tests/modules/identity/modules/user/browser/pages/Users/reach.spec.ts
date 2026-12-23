import { test } from '@playwright/test';
import { signInAsAdmin, signInAsOrdinaryUser } from '../../../../../../../browser/support/session';
import { AppLayout } from '../../../../../../web_shell/modules/app/browser/components/AppLayout';
import { SettingsIndexPage } from '../../../../../../settings/browser/pages/Index/SettingsIndexPage';
import { UsersPage } from './UsersPage';

test('an admin reaches Users from Settings, in the ordinary frame, and the trail leads back to Settings', async ({
    page,
}) => {
    await signInAsAdmin(page);
    const layout = new AppLayout(page);
    await layout.openNavigation('Settings');
    const settings = new SettingsIndexPage(page);
    await settings.assertLoaded();
    await layout.assertNavigationCurrent('Settings');
    await settings.openCard('Users');
    const users = new UsersPage(page);
    await users.assertLoaded();
    await users.assertInTheOrdinaryFrame();
    await layout.assertNavigationCurrent('Settings');
    await layout.foldSidebar();
    await layout.assertEveryEntryHasAnIconWhenFolded();
    await users.assertNoJavaScriptErrors();
    await users.goBackToSettingsByTheTrail();
    await settings.assertLoaded();
});

test('an ordinary person has no Settings and is refused the people’s page', async ({ page }) => {
    await signInAsOrdinaryUser(page);
    await new AppLayout(page).assertNavigationHas('Cars');
    await new AppLayout(page).assertNavigationLacks('Settings');
    await new UsersPage(page).assertRefused();
});

test('the old address of the administration leads to the page in the app', async ({ page }) => {
    await signInAsAdmin(page);
    const users = new UsersPage(page);
    await users.openOldAddress();
    await users.assertLoaded();
    await users.assertPath(/\/app\/settings\/users$/);
});
