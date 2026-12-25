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
    // Cancelling and opening the dialog anew does not bring the refusal back.
    await form.assertReopensWithoutTheRefusal(() => list.startNewCar());
});

test('the dialog has a Cancel that closes it and leaves the list as it was', async ({ page }) => {
    await signInAsAdmin(page);
    const list = await new CarIndexPage(page).visit();
    await list.startNewCar();
    const form = new CarFormPage(page);
    await form.assertLoaded();
    await form.cancel();
    await form.assertStillOverTheList();
});

test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('the dialog fills the screen', async ({ page }) => {
        await signInAsAdmin(page);
        const list = await new CarIndexPage(page).visit();
        await list.startNewCar();
        const form = new CarFormPage(page);
        await form.assertLoaded();
        await form.assertFillsTheScreen();
    });
});
