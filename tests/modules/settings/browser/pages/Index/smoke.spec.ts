import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../browser/support/session';
import { AppLayout } from '../../../../web_shell/modules/app/browser/components/AppLayout';
import { UsersPage } from '../../../../identity/modules/user/browser/pages/Users/UsersPage';
import { SettingsIndexPage } from './SettingsIndexPage';

test('the settings page is reached from the sidebar, shows a card for each kind and opens the page it names', async ({
    page,
}) => {
    await signInAsAdmin(page);
    await new AppLayout(page).assertNavigationHas('Artifacts');
    await new AppLayout(page).openNavigation('Settings');
    const settings = new SettingsIndexPage(page);
    await settings.assertLoaded();
    await settings.assertHasCard('Users');
    await settings.assertHasCard('Service accounts');
    await settings.assertShapeOfAnIndexPage();
    await settings.assertNoJavaScriptErrors();
    await settings.openCard('Users');
    await new UsersPage(page).assertLoaded();
});
