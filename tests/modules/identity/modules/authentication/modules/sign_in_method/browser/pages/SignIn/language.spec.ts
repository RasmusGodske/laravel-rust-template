import { test } from '@playwright/test';
import { SignInPage } from './SignInPage';

// The language of a request: the person's setting, then the app's (`APP_LANGUAGE`, English); the browser's only when `APP_LANGUAGE_FROM_BROWSER` is on, which it is not here.

test.describe('a browser that asks for Danish', () => {
    test.use({ locale: 'da-DK', extraHTTPHeaders: { 'Accept-Language': 'da-DK,da;q=0.9' } });

    test('gets an English page all the same, marked as English and left to right', async ({ page }) => {
        const signIn = new SignInPage(page);
        await signIn.go();
        await signIn.assertSpokenIn('en', 'Sign in', 'ltr');
    });
});

test.describe('a browser that asks for a language the app does not have', () => {
    test.use({ locale: 'fr-FR', extraHTTPHeaders: { 'Accept-Language': 'fr-FR,fr;q=0.9' } });

    test('gets the app default, English', async ({ page }) => {
        const signIn = new SignInPage(page);
        await signIn.go();
        await signIn.assertSpokenIn('en', 'Sign in', 'ltr');
    });
});
