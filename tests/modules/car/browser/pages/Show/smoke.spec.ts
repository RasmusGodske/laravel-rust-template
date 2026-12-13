import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../browser/support/session';
import { unique } from '../../../../../browser/support/names';
import { CarFormPage } from '../Form/CarFormPage';
import { CarShowPage } from './CarShowPage';

test('a car page loads, for a car the test made, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const name = unique('Smoke car');
    const form = await new CarFormPage(page).visit();
    await form.fill({ name, make: 'Saab', modelYear: 1990 });
    await form.save();
    const show = new CarShowPage(page, name);
    await show.assertIsCarPage();
    await show.assertDescribedAs('Saab, 1990');
    await show.assertNoJavaScriptErrors();
});
