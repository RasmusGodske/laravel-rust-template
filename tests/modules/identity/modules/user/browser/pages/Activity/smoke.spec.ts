import { test } from '@playwright/test';
import { signInAsAdmin, ADMIN } from '../../../../../../../browser/support/session';
import { unique } from '../../../../../../../browser/support/names';
import { CarIndexPage } from '../../../../../../car/browser/pages/Index/CarIndexPage';
import { CarFormPage } from '../../../../../../car/browser/pages/Form/CarFormPage';
import { UsersPage } from '../Users/UsersPage';
import { ActivityPage } from './ActivityPage';

test('the activity page loads, showing what the test just did, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const list = await new CarIndexPage(page).visit();
    await list.startNewCar();
    const form = new CarFormPage(page);
    await form.assertLoaded();
    await form.fill({ name: unique('Smoke car'), make: 'Volvo', modelYear: 2001 });
    await form.save();

    const users = await new UsersPage(page).visit();
    await users.openActivityOf(ADMIN.email);
    const activity = new ActivityPage(page);
    await activity.assertLoaded();
    await activity.assertShows('A car was created');
    await activity.assertShapeOfAnIndexPage();
    await activity.assertNoJavaScriptErrors();
});
