import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { SecurityPage } from '../modules/identity/modules/authentication/browser/pages/Security/SecurityPage';
import { SignInPage } from '../modules/identity/modules/authentication/modules/sign_in_method/browser/pages/SignIn/SignInPage';
import { signInAsOrdinaryUser } from './support/session';

// A user flow in a real browser with a virtual authenticator: a person who closes the browser's passkey window is not left with a button that loads for
// ever. The browser's request is made never to settle (what some browsers and password managers do when their window is closed); Cancel gives the page back,
// says nothing red, and a second try works.

/** A virtual authenticator that holds the passkeys and answers the browser's requests at once. */
async function withAVirtualAuthenticator(page: Page): Promise<CDPSession> {
    const client = await page.context().newCDPSession(page);
    await client.send('WebAuthn.enable');
    await client.send('WebAuthn.addVirtualAuthenticator', {
        options: {
            protocol: 'ctap2',
            transport: 'internal',
            hasResidentKey: true,
            hasUserVerification: true,
            isUserVerified: true,
            automaticPresenceSimulation: true,
        },
    });
    return client;
}

/** Makes the first `how` call of the browser never settle, as a closed window does; later calls go to the browser as they are. */
async function theFirstCallNeverSettles(page: Page, how: 'get' | 'create'): Promise<void> {
    await page.addInitScript((method) => {
        const credentials = navigator.credentials;
        const original = credentials[method as 'get' | 'create'].bind(credentials);
        let calls = 0;
        // The offer inside the email field (a conditional request) waits until it is dropped, as a browser's does until a person picks the passkey; the
        // first call a button press makes never settles at all; any later call goes to the browser as it is.
        (credentials as unknown as Record<string, unknown>)[method] = (options: {
            mediation?: string;
            signal?: AbortSignal;
        }) => {
            if (options?.mediation === 'conditional')
                return new Promise((_, reject) =>
                    options.signal?.addEventListener('abort', () => reject(new DOMException('dropped', 'AbortError'))),
                );
            return ++calls === 1 ? new Promise(() => {}) : original(options as never);
        };
    }, how);
}

test('a person who closes the passkey window is not left waiting: Cancel gives the page back, and a second try works when making one and when signing in', async ({
    page,
}) => {
    await withAVirtualAuthenticator(page);
    await theFirstCallNeverSettles(page, 'create');
    await theFirstCallNeverSettles(page, 'get');
    await signInAsOrdinaryUser(page);

    // Making one: the browser's window never answers.
    const security = new SecurityPage(page);
    await security.openSection('factors');
    await security.startMakingAPasskey('Test key');
    await security.assertWaitingForThePasskeyToBeMade();
    await security.cancelMakingTheAPasskey();
    await security.tryMakingTheAPasskeyAgain();
    await security.assertPasskeyListed('Test key');

    // Signing in: the same, on the sign-in page, and every way is there again after the Cancel.
    await page.context().clearCookies();
    const signIn = await new SignInPage(page).visit();
    await signIn.pressPasskey();
    await signIn.assertWaitingForThePasskey();
    await signIn.cancelThePasskey();
    await signIn.assertAllWaysAreBack();
    await signIn.pressPasskey();
    await signIn.assertPath(/\/app/);
});
