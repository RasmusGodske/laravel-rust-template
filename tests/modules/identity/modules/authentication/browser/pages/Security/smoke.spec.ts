import { test } from '@playwright/test';
import { signInAsAdmin } from '../../../../../../../browser/support/session';
import { unique } from '../../../../../../../browser/support/names';
import { SecurityPage } from './SecurityPage';

test('the security page loads, with a token the test made, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const security = await new SecurityPage(page).visit();
    await security.openSection('tokens');
    const name = unique('Smoke token');
    await security.makeToken(name);
    await security.assertTokenListed(name);
    await security.assertNoJavaScriptErrors();
});

test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('sessions and tokens are rows that say every fact, and the cards are compact', async ({ page }) => {
        await signInAsAdmin(page);
        const security = await new SecurityPage(page).visit();
        await security.assertCardsAreCompact();
        await security.openSection('tokens');
        await security.makeToken(unique('Phone token'));
        await security.assertRowsAndNotATable('token-rows', ['Created', 'Last used', 'Expires']);
        await security.openSection('sessions');
        await security.assertRowsAndNotATable('session-rows', ['Signed in with', 'Where from', 'Last seen']);
    });
});
