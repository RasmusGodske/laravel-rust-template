import { test } from '@playwright/test';
import { MagicLinkPage } from './MagicLinkPage';

test('the magic-link page loads without JavaScript errors', async ({ page }) => {
    const magicLink = await new MagicLinkPage(page).visit();
    await magicLink.assertNoJavaScriptErrors();
});
