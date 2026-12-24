import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../../../browser/support/session';
import { AppLayout } from '../../../../../../../../web_shell/modules/app/browser/components/AppLayout';
import { SettingsIndexPage } from '../../../../../../../../settings/browser/pages/Index/SettingsIndexPage';
import { SignInSettingShowPage } from './SignInSettingShowPage';

test('an admin reaches the sign-in settings from a card on Settings; OpenID Connect is not a box to tick: its page is offered with whether it is on; the page loads without JavaScript errors', async ({
    page,
}) => {
    await signInAsAdmin(page);
    await new AppLayout(page).openNavigation('Settings');
    const settings = new SettingsIndexPage(page);
    await settings.assertLoaded();
    await settings.assertHasCard('Sign-in');
    await settings.openCard('Sign-in');
    const sign = new SignInSettingShowPage(page);
    await sign.assertLoaded();
    await sign.assertTrailFromSettings();
    await sign.assertNotATickBox('OpenID Connect');
    await sign.assertPageOfMethodOffered('OpenID Connect providers', true);
    await sign.assertMethodSays(/^(On|Off): /);
    await sign.assertNoJavaScriptErrors();
});
