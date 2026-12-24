import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../../../../../browser/support/session';
import { OidcIndexPage } from '../Index/OidcIndexPage';
import { OidcShowPage } from '../Show/OidcShowPage';
import { OidcNewPage } from './OidcNewPage';

const unique = () => `smoke${Date.now()}`;

test('a provider is added from the form, its page opens with the key fixed and the secret only set, and removing it leaves the list without it', async ({
    page,
}) => {
    await signInAsAdmin(page);
    const key = unique();
    const label = `Smoke ${key}`;
    const form = await new OidcNewPage(page).visit();
    await form.assertNoJavaScriptErrors();
    await form.add({
        label,
        key,
        issuer: 'https://idp.smoke.example',
        clientId: 'app-smoke',
        secret: 'a-secret-that-is-not-shown',
    });
    const show = new OidcShowPage(page, label);
    await show.assertLoaded();
    await show.assertKeyIsFixedAndSecretOnlySet();
    await show.assertNoJavaScriptErrors();
    await show.remove();
    const list = new OidcIndexPage(page);
    await list.assertLoaded();
    await list.assertNotListed(label);
});
