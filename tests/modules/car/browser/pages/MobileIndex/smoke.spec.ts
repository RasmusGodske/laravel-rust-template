import { test } from '@playwright/test';
import { unique } from '../../../../../browser/support/names';
import { signInAsAdmin } from '../../../../../browser/support/session';
import { CarFormPage } from '../Form/CarFormPage';
import { CarIndexPage } from '../Index/CarIndexPage';
import { CarMobileIndexPage } from './CarMobileIndexPage';

test('the phone list of cars loads, with a car the test made, without JavaScript errors', async ({ page }) => {
    // The test builds its own car in the app, then looks at it from the phone's pages: one session serves both areas.
    await signInAsAdmin(page);
    const name = unique('Phone car');
    const list = await new CarIndexPage(page).visit();
    await list.startNewCar();
    const form = new CarFormPage(page);
    await form.fill({ name, make: 'Saab', modelYear: 1990 });
    await form.save();

    await page.setViewportSize({ width: 390, height: 844 });
    const phoneList = await new CarMobileIndexPage(page).visit();
    await phoneList.assertListed(name, 'Saab, 1990');
    await phoneList.assertNoJavaScriptErrors();
});
