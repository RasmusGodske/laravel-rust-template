#!/usr/bin/env node
/**
 * Renders every page of the running app, on a desktop and a phone, into a folder for review:
 *
 *   npm run screenshots                       into storage/screenshots/<page>-<desktop|mobile>.png and a README.md
 *   npm run screenshots -- --out review-pics  into another folder
 *   npm run screenshots -- --only car,users   only the named screens (the `name` of an entry in screenshot-pages.mjs)
 *
 * Pages that need someone signed in are opened as the admin of the dev seed, so the data shows (`npm run dev:start`
 * seeds it). A page that fails to open, raises a JavaScript error or comes back empty is listed and the exit code is 1.
 * The app must be running; `APP_URL` says where (default http://localhost:8000).
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { PAGES, VIEWPORTS } from './screenshot-pages.mjs';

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
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const out = resolve(option('--out') ?? 'storage/screenshots');
const only = option('--only')?.split(',');
const base = process.env.APP_URL ?? 'http://localhost:8000';
const email = process.env.DEV_EMAIL ?? 'admin@example.com';
const password = process.env.DEV_PASSWORD ?? 'dev-password-1234';

async function signIn(page) {
    await page.goto(`${base}/auth/sign-in`);
    await page.getByLabel(/Email/).first().fill(email);
    await page
        .getByLabel(/Password/)
        .first()
        .fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.waitForURL(/\/(app|mobile)/);
}

const { chromium } = playwright();
const browser = await chromium.launch();
const screens = PAGES.filter((entry) => !only || only.includes(entry.name));
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const taken = [];
const problems = [];
try {
    for (const view of VIEWPORTS) {
        const { name: viewName, ...contextOptions } = view;
        const signedIn = await browser.newContext(contextOptions);
        const admin = await signedIn.newPage();
        await signIn(admin);
        for (const entry of screens) {
            const context = entry.as === 'admin' ? signedIn : await browser.newContext(contextOptions);
            const page = await context.newPage();
            const errors = [];
            page.on('pageerror', (error) => errors.push(error.message));
            const file = `${entry.name}-${viewName}.png`;
            try {
                if (entry.open) await entry.open(page, base);
                else await page.goto(`${base}${entry.path}`);
                await page.waitForLoadState('load');
                const text = (await page.innerText('body')).trim();
                if (text.length < 10) errors.push('the page is empty');
                await page.screenshot({ path: join(out, file), fullPage: true });
                taken.push({ entry, viewName, file, url: page.url().replace(base, '') });
                for (const error of errors) problems.push(`${entry.name} (${viewName}): ${error}`);
            } catch (error) {
                problems.push(`${entry.name} (${viewName}): ${String(error.message ?? error).split('\n')[0]}`);
            } finally {
                await page.close();
                if (entry.as !== 'admin') await context.close();
            }
        }
        await signedIn.close();
    }
} finally {
    await browser.close();
}

const rows = taken.map(
    ({ entry, viewName, file, url }) => `| ${entry.page} | ${viewName} | \`${url}\` | [${file}](${file}) |`,
);
writeFileSync(
    join(out, 'README.md'),
    ['# Screenshots', '', '| Page | View | Address | Picture |', '| --- | --- | --- | --- |', ...rows, ''].join('\n'),
);
console.log(`${taken.length} pictures in ${out}`);
if (problems.length > 0) {
    console.error(`\n${problems.length} problem(s):\n${problems.map((problem) => `  ${problem}`).join('\n')}`);
    process.exit(1);
}
