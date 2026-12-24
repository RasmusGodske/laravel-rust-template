import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../browser/support/session';
import { unique } from '../../../../../browser/support/names';
import { CarFormPage } from '../Form/CarFormPage';
import { CarIndexPage } from '../Index/CarIndexPage';
import { CarShowPage } from './CarShowPage';

test('a car page loads, for a car the test made, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const name = unique('Smoke car');
    const list = await new CarIndexPage(page).visit();
    await list.startNewCar();
    const form = new CarFormPage(page);
    await form.assertLoaded();
    await form.fill({ name, make: 'Saab', modelYear: 1990 });
    await form.save();
    const show = new CarShowPage(page, name);
    await show.assertIsCarPage();
    await show.assertDescribedAs('Saab, 1990');
    await show.assertNoJavaScriptErrors();
});
