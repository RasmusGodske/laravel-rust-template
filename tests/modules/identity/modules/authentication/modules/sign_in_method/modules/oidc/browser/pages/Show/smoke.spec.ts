import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../../../../../browser/support/session';
import { OidcNewPage } from '../New/OidcNewPage';
import { OidcIndexPage } from '../Index/OidcIndexPage';
import { OidcShowPage } from './OidcShowPage';

test('an added provider is opened from the list, renamed, and removed; its page loads without JavaScript errors', async ({
    page,
}) => {
    await signInAsAdmin(page);
    const key = `show${Date.now()}`;
    const form = await new OidcNewPage(page).visit();
    await form.add({
        label: `Show ${key}`,
        key,
        issuer: 'https://idp.show.example',
        clientId: 'app-show',
        secret: 'another-secret',
    });
    await new OidcShowPage(page, `Show ${key}`).assertLoaded();
    const list = await new OidcIndexPage(page).visit();
    await list.open(`Show ${key}`);
    const show = new OidcShowPage(page, `Show ${key}`);
    await show.assertLoaded();
    await show.rename(`Renamed ${key}`);
    const renamed = new OidcShowPage(page, `Renamed ${key}`);
    await renamed.assertLoaded();
    await renamed.assertNoJavaScriptErrors();
    await renamed.remove();
    await new OidcIndexPage(page).assertLoaded();
});
