#!/usr/bin/env node
/**
 * Opens a page of the running app in the headless browser, signs in with the dev login, and saves a screenshot,
 * so an agent can see its own work.
 *
 *   npm run screenshot -- /app/cars out.png                 the cars list
 *   npm run screenshot -- /app/cars/<id> out.png            one car
 *   npm run screenshot -- /app/cars out.png --as user@example.com
 *   npm run screenshot -- /app/cars out.png --phone                   the same on a phone (390 wide)
 *
 * It prints the page's text, so a screenshot is not the only way to check it. The app must be running (`npm run dev:start`).
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const require = createRequire(import.meta.url);
function playwright() {
    try {
        return require('playwright');
    } catch {
        // Playwright is installed globally in the dev container.
        return createRequire(`${execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim()}/`)('playwright');
    }
}

const args = process.argv.slice(2);
const phone = args.includes('--phone');
const as = args.includes('--as') ? args[args.indexOf('--as') + 1] : 'admin@example.com';
const [path = '/app/cars', out = 'screenshot.png'] = args.filter(
    (arg, index) => !arg.startsWith('--') && args[index - 1] !== '--as',
);
const base = process.env.APP_URL ?? 'http://localhost:8000';
const password = process.env.DEV_PASSWORD ?? 'dev-password-1234';

const { chromium } = playwright();
const browser = await chromium.launch();
try {
    const page = await browser.newPage({
        viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    });
    await page.goto(`${base}/auth/sign-in`);
    await page.getByLabel(/Email/).first().fill(as);
    await page
        .getByLabel(/Password/)
        .first()
        .fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.waitForURL(/\/app/);
    if (path !== '/app/cars') await page.goto(`${base}${path}`);
    await page.waitForSelector('h1');
    mkdirSync(dirname(resolve(out)), { recursive: true });
    await page.screenshot({ path: resolve(out), fullPage: true });
    console.log(`Saved ${resolve(out)}\n---\n${(await page.innerText('body')).trim().slice(0, 1500)}`);
} finally {
    await browser.close();
}
