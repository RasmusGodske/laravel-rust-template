import { test } from '@playwright/test';
import { SignInPage } from './SignInPage';

test('a wrong password stays on the sign-in page', async ({ page }) => {
    const signIn = await new SignInPage(page).visit();
    await signIn.signIn('admin@example.com', 'not-the-password');
    await signIn.assertStillHere();
    await signIn.assertKeptTheEmailAndEmptiedThePassword('admin@example.com');
});
