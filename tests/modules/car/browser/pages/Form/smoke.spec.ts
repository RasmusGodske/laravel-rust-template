import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../browser/support/session';
import { unique } from '../../../../../browser/support/names';
import { CarIndexPage } from '../Index/CarIndexPage';
import { CarFormPage } from './CarFormPage';

test('the button opens the form in a dialog over the list, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const list = await new CarIndexPage(page).visit();
    await list.startNewCar();
    const form = new CarFormPage(page);
    await form.assertLoaded();
    await form.assertNoJavaScriptErrors();
});

test('a model year typed as words is refused at the field, and the dialog stays open', async ({ page }) => {
    await signInAsAdmin(page);
    const list = await new CarIndexPage(page).visit();
    await list.startNewCar();
    const form = new CarFormPage(page);
    await form.fill({ name: unique('Refused car'), make: 'Volvo', modelYear: 1998 });
    await form.fillModelYear('nineteen ninety-eight');
    await form.save();
    await form.assertRefusedAtAField();
    await form.assertStillOverTheList();
});
