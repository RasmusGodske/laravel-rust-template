import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../browser/support/session';
import { unique } from '../../../../../browser/support/names';
import { CarFormPage } from '../Form/CarFormPage';
import { CarShowPage } from '../Show/CarShowPage';
import { CarIndexPage } from './CarIndexPage';

test('the cars list loads, with a car the test made, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const name = unique('Smoke car');
    const list = await new CarIndexPage(page).visit();
    await list.startNewCar();
    const form = new CarFormPage(page);
    await form.fill({ name, make: 'Volvo', modelYear: 1998 });
    await form.save();
    await list.visit();
    await list.assertListed(name, 'Volvo', 1998);
    await list.assertShapeOfAnIndexPage();
    await list.assertNoJavaScriptErrors();
});

test('a car opens from its row’s menu', async ({ page }) => {
    await signInAsAdmin(page);
    const name = unique('Menu car');
    const list = await new CarIndexPage(page).visit();
    await list.startNewCar();
    const form = new CarFormPage(page);
    await form.fill({ name, make: 'Saab', modelYear: 1990 });
    await form.save();
    await list.visit();
    await list.openFromMenu(name);
    await new CarShowPage(page, name).assertLoaded();
});
