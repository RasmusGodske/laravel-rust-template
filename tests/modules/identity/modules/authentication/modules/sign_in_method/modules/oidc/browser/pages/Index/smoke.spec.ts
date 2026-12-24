import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../../../../../browser/support/session';
import { AppLayout } from '../../../../../../../../../../web_shell/modules/app/browser/components/AppLayout';
import { SettingsIndexPage } from '../../../../../../../../../../settings/browser/pages/Index/SettingsIndexPage';
import { SignInSettingShowPage } from '../../../../../../sign_in_setting/browser/pages/Show/SignInSettingShowPage';
import { OidcIndexPage } from './OidcIndexPage';

test('the providers page is reached from the Sign-in page, and loads without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    await new AppLayout(page).openNavigation('Settings');
    await new SettingsIndexPage(page).openCard('Sign-in');
    const sign = new SignInSettingShowPage(page);
    await sign.assertLoaded();
    await sign.openPageOfMethod('OpenID Connect providers');
    const providers = new OidcIndexPage(page);
    await providers.assertLoaded();
    await providers.assertTrailFromSettings();
    await providers.assertNoJavaScriptErrors();
});
