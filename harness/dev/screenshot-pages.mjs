/**
 * Every page of the app and how to open it for a screenshot: one entry per page folder under
 * `tests/modules/**\/browser/pages/<Page>/` (the folder every page has, for its smoke test), so the screenshot tool
 * covers every page and a test (`screenshot-pages.test.mjs`) fails when a page has no entry here.
 *
 * `as` is who looks: `admin` (signed in with the dev login, see the seed) or `guest`. `path` is where the page is;
 * `open` is for a page that has no fixed address (one car, one person's activity, a consent screen): it gets the
 * signed-in `page` and the `base` URL and leaves the page showing.
 */

/** Registers an MCP client the way a real one is and opens the consent page it leads to. */
async function openConsent(page, base) {
    const redirect = 'http://127.0.0.1:7777/callback';
    const registered = await page.request.post(`${base}/api/oauth/register`, {
        data: { client_name: 'Notes assistant', redirect_uris: [redirect] },
    });
    const { client_id: clientId } = await registered.json();
    const query = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirect,
        response_type: 'code',
        code_challenge: 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
        code_challenge_method: 'S256',
        state: 'screenshot',
    });
    await page.goto(`${base}/app/oauth/authorize?${query}`);
}

/** Opens the first car of the list (a click on its row): its page, or its edit form. */
const firstCar = (suffix) => async (page, base) => {
    await page.goto(`${base}/app/cars`);
    await page.getByRole('row').nth(1).click();
    await page.waitForURL(/\/app\/cars\/[0-9a-f-]{36}$/);
    if (suffix) await page.goto(`${page.url()}${suffix}`);
};

/** Opens the activity of the first person in the users list. */
async function firstActivity(page, base) {
    await page.goto(`${base}/app/settings/users`);
    await page.getByRole('row').nth(1).getByRole('button', { name: 'Actions' }).click();
    await page.getByRole('menuitem', { name: 'Activity' }).click();
    await page.waitForURL(/\/activity/);
}

/** Opens the two-factor page of the first person in the users list. */
async function firstPersonFactors(page, base) {
    await page.goto(`${base}/app/settings/users`);
    await page.getByRole('row').nth(1).getByRole('button', { name: 'Actions' }).click();
    await page.getByRole('menuitem', { name: 'Two-factor' }).click();
    await page.waitForURL(/\/factors/);
}

export const PAGES = [
    { page: 'Index', name: 'cars', as: 'admin', path: '/app/cars' },
    { page: 'Show', name: 'car', as: 'admin', open: firstCar('') },
    { page: 'Form', name: 'car-new', as: 'admin', path: '/app/cars/create' },
    { page: 'Form', name: 'car-edit', as: 'admin', open: firstCar('/edit') },
    { page: 'MobileIndex', name: 'mobile-cars', as: 'admin', path: '/mobile/app/cars' },
    { page: 'Index', name: 'settings', as: 'admin', path: '/app/settings' },
    { page: 'Index', name: 'oidc-providers', as: 'admin', path: '/app/settings/sign-in/oidc' },
    { page: 'New', name: 'oidc-provider-new', as: 'admin', path: '/app/settings/sign-in/oidc/create' },
    { page: 'Show', name: 'sign-in-settings', as: 'admin', path: '/app/settings/sign-in' },
    { page: 'Users', name: 'users', as: 'admin', path: '/app/settings/users' },
    { page: 'UserInvite', name: 'user-invite', as: 'admin', path: '/app/settings/users/create' },
    { page: 'Activity', name: 'activity', as: 'admin', open: firstActivity },
    { page: 'ServiceAccounts', name: 'service-accounts', as: 'admin', path: '/app/settings/service-accounts' },
    {
        page: 'ServiceAccountNew',
        name: 'service-account-new',
        as: 'admin',
        path: '/app/settings/service-accounts/create',
    },
    { page: 'Profile', name: 'profile', as: 'admin', path: '/app/settings/profile' },
    { page: 'PersonFactors', name: 'person-factors', as: 'admin', open: firstPersonFactors },
    { page: 'Security', name: 'security', as: 'admin', path: '/app/settings/security' },
    { page: 'Consent', name: 'consent', as: 'admin', open: openConsent },
    { page: 'SignIn', name: 'sign-in', as: 'guest', path: '/auth/sign-in' },
    { page: 'SignUp', name: 'sign-up', as: 'guest', path: '/auth/sign-up' },
    { page: 'MobileSignIn', name: 'mobile-sign-in', as: 'guest', path: '/mobile/auth/sign-in' },
    { page: 'ResetPassword', name: 'reset-password', as: 'guest', path: '/auth/reset-password/a-token-nobody-issued' },
    { page: 'MagicLink', name: 'magic-link', as: 'guest', path: '/auth/sign-in/magic-link/a-token-nobody-issued' },
    // Only a person in the middle of a sign-in sees this page; anyone else is sent to the sign-in page, which is what this shows.
    { page: 'SecondFactor', name: 'second-factor', as: 'guest', path: '/auth/second-factor' },
    { page: 'Error', name: 'not-found', as: 'guest', path: '/a-page-nobody-wrote' },
];

/** Desktop and phone: every page is rendered at both. */
export const VIEWPORTS = [
    { name: 'desktop', viewport: { width: 1280, height: 800 } },
    { name: 'mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
];
