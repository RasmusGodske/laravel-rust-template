import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../browser/support/session';
import { CarIndexPage } from './CarIndexPage';

test('a person who may create cars is offered the control to add one', async ({ page }) => {
    await signInAsAdmin(page);
    const list = await new CarIndexPage(page).visit();
    await list.assertCanAddCar();
});
