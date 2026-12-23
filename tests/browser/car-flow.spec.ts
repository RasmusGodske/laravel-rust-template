import { test } from '@playwright/test';
import { ActivityPage } from '../modules/identity/modules/user/browser/pages/Activity/ActivityPage';
import { UsersPage } from '../modules/identity/modules/user/browser/pages/Users/UsersPage';
import { CarFormPage } from '../modules/car/browser/pages/Form/CarFormPage';
import { CarIndexPage } from '../modules/car/browser/pages/Index/CarIndexPage';
import { CarShowPage } from '../modules/car/browser/pages/Show/CarShowPage';
import { AppLayout } from '../modules/web_shell/modules/app/browser/components/AppLayout';
import { unique } from './support/names';
import { ADMIN, signInAsAdmin } from './support/session';

// A user flow, start to end across modules: sign in, add a car, change it, and find both in the activity log.
test('an admin adds a car, edits it and sees both in the activity log', async ({ page }) => {
    const name = unique('Flow car');

    await signInAsAdmin(page);
    await new AppLayout(page).openNavigation('Cars');
    const list = new CarIndexPage(page);
    await list.assertLoaded();
    await list.startNewCar();

    const form = new CarFormPage(page);
    await form.assertLoaded();
    await form.fill({ name, make: 'Volvo', modelYear: 1998 });
    await form.save();

    const show = new CarShowPage(page, name);
    await show.assertIsCarPage();
    await show.assertDescribedAs('Volvo, 1998');
    await show.edit();
    await form.fill({ name, make: 'Saab', modelYear: 1998 });
    await form.save();
    await show.assertDescribedAs('Saab, 1998');

    await new AppLayout(page).openNavigation('Cars');
    await list.assertListed(name, 'Saab', 1998);

    const users = await new UsersPage(page).visit();
    await users.openActivityOf(ADMIN.email);
    const activity = new ActivityPage(page);
    await activity.assertLoaded();
    await activity.assertShows('A car was created');
    await activity.assertShows('A car was changed');
});
