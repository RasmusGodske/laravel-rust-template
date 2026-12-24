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
    await list.assertMainActionAtTheTopRight();
    await list.startNewCar();
    const form = new CarFormPage(page);
    await form.fill({ name, make: 'Volvo', modelYear: 1998 });
    await form.save();
    await list.visit();
    await list.assertListed(name, 'Volvo', 1998);
    await list.assertShapeOfAnIndexPage();
    await list.assertNoJavaScriptErrors();
});

test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('the cars are rows with the search above, not a cut-off table, and a tap opens a car', async ({ page }) => {
        await signInAsAdmin(page);
        const name = unique('Phone car');
        const list = await new CarIndexPage(page).visit();
        await list.startNewCar();
        const form = new CarFormPage(page);
        await form.fill({ name, make: 'Saab', modelYear: 1990 });
        await form.save();
        await list.visit();
        await list.assertRowsAndNotATable();
        await list.assertMainActionAtTheTopRight();
        await list.tapRow(name);
        await new CarShowPage(page, name).assertIsCarPage();
    });
});
