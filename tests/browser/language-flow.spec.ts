import { expect, test } from '@playwright/test';

// The language of a request: the person's setting, then the browser's, then the app's. Here, the browser's.

test('a browser that asks for Danish gets a Danish page, marked as Danish and left to right', async ({ browser }) => {
    const context = await browser.newContext({
        locale: 'da-DK',
        extraHTTPHeaders: { 'Accept-Language': 'da-DK,da;q=0.9' },
    });
    const page = await context.newPage();
    await page.goto('/auth/sign-in');

    await expect(page.getByRole('heading', { name: 'Log ind', level: 1 })).toBeVisible();
    await expect(page.locator('[lang="da"]').first()).toBeVisible();
    await expect(page.locator('[dir="ltr"]').first()).toBeVisible();
    await context.close();
});

test('a browser that asks for nothing we have gets the app default, English', async ({ browser }) => {
    const context = await browser.newContext({
        locale: 'fr-FR',
        extraHTTPHeaders: { 'Accept-Language': 'fr-FR,fr;q=0.9' },
    });
    const page = await context.newPage();
    await page.goto('/auth/sign-in');

    await expect(page.getByRole('heading', { name: 'Sign in', level: 1 })).toBeVisible();
    await context.close();
});
