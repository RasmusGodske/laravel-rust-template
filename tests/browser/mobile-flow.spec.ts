import { test } from '@playwright/test';
import { MobileSignInPage } from '../modules/identity/modules/authentication/modules/sign_in_method/browser/pages/MobileSignIn/MobileSignInPage';
import { CarMobileIndexPage } from '../modules/car/browser/pages/MobileIndex/CarMobileIndexPage';
import { MobileLayout } from '../modules/web_shell/modules/mobile/browser/components/MobileLayout';
import { ADMIN } from './support/session';

test.use({ viewport: { width: 390, height: 844 } });

// The phone is web pages: sign in on the phone's page, land on the phone's cars, sign out, and be sent back to the phone's sign-in.
test('a person signs in on the phone, sees the cars with the tab bar, and signs out', async ({ page }) => {
    const layout = new MobileLayout(page);

    const cars = new CarMobileIndexPage(page);
    await cars.go();
    const signIn = new MobileSignInPage(page);
    await signIn.assertStillHere();
    await layout.assertNoTabs();

    await signIn.signIn(ADMIN.email, ADMIN.password);
    await cars.assertLoaded();
    await cars.assertPath(/\/mobile\/app\/cars/);
    await layout.assertTab('Cars');

    await layout.signOut();
    await signIn.assertStillHere();
    await layout.assertNoTabs();
});
