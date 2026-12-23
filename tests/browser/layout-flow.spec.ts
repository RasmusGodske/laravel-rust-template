import { test } from '@playwright/test';
import { ProfilePage } from '../modules/identity/modules/user/browser/pages/Profile/ProfilePage';
import { CarIndexPage } from '../modules/car/browser/pages/Index/CarIndexPage';
import { AppLayout } from '../modules/web_shell/modules/app/browser/components/AppLayout';
import { signInAsAdmin } from './support/session';

// One persistent layout per shell: moving between two pages swaps the page and leaves the layout where it is.
test('the app layout stays while the page changes', async ({ page }) => {
    await signInAsAdmin(page);
    const layout = new AppLayout(page);
    const cars = new CarIndexPage(page);
    await cars.assertLoaded();
    await layout.markLayout();

    await layout.openPersonalSettings();
    await new ProfilePage(page).assertLoaded();
    await layout.assertLayoutWasKept();

    await layout.openNavigation('Cars');
    await cars.assertLoaded();
    await layout.assertLayoutWasKept();
});

// In the strip of icons the account is the avatar alone, and it is in the middle of the strip.
test('the account in the strip of icons is centred', async ({ page }) => {
    await signInAsAdmin(page);
    const layout = new AppLayout(page);
    await new ProjectIndexPage(page).visit();
    await layout.foldSidebar();
    await layout.assertAccountCentredInTheStrip();
});
