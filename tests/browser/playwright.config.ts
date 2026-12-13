import { defineConfig, devices } from '@playwright/test';

/**
 * Browser tests run against a running app, built or in development: `APP_URL` says where (default http://localhost:8000),
 * and the seeded dev data must be there (`npm run dev:start` does it; CI seeds the built image).
 *
 * Two kinds, by where they live:
 *   - the tests of one page sit with its module, in the page's own folder:
 *     tests/modules/<module>/browser/pages/<Page>/ (its page object, its smoke test, any other test of the page)
 *   - a user flow, a click-through from start to end across pages, sits in tests/browser/<flow>.spec.ts
 *
 * The sign-up page exists only while sign-up is open, so start the app with AUTH_SIGN_UP=both.
 */
export default defineConfig({
    testDir: '..',
    testMatch: ['modules/**/browser/pages/*/*.spec.ts', 'browser/*.spec.ts'],
    fullyParallel: false,
    workers: 1,
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI
        ? [['list'], ['html', { open: 'never', outputFolder: '../../target/playwright-report' }]]
        : 'list',
    outputDir: '../../target/playwright-results',
    use: {
        baseURL: process.env.APP_URL ?? 'http://localhost:8000',
        viewport: { width: 1280, height: 800 },
        trace: 'retain-on-failure',
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
