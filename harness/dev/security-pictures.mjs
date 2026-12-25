#!/usr/bin/env node
/**
 * The pictures of the Security pages that need something done first (a token made, a dialog opened), for a pull request's `docs/ux/` folder:
 *
 *   node harness/dev/security-pictures.mjs docs/ux/2026-12-24-security-split
 *
 * The app must be running (`npm run dev:start`). Each page is taken whole (the window grows to the page), at desktop and phone width.
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { growToContent } from './growToContent.mjs';

const require = createRequire(import.meta.url);
const playwright = () => {
    try {
        return require('playwright');
    } catch {
        return createRequire(`${execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim()}/`)('playwright');
    }
};
const out = resolve(process.argv[2] ?? 'docs/ux/security');
// One view at a time (`mobile` or `desktop`): reset the dev data between, so each width starts with no tokens and no second step.
const only = process.argv[3];
mkdirSync(out, { recursive: true });
const base = process.env.APP_URL ?? 'http://localhost:8000';
const { chromium } = playwright();
const browser = await chromium.launch();
try {
    for (const [view, viewport] of [
        ['mobile', { width: 390, height: 844 }],
        ['desktop', { width: 1280, height: 800 }],
    ].filter(([view]) => !only || view === only)) {
        const page = await browser.newPage({ viewport });
        await page.goto(`${base}/auth/sign-in`);
        await page.getByLabel(/Email/).first().fill('admin@example.com');
        await page
            .getByLabel(/Password/)
            .first()
            .fill(process.env.DEV_PASSWORD ?? 'dev-password-1234');
        await page.getByRole('button', { name: 'Sign in' }).click();
        await page.waitForURL(/\/app/);
        const shot = async (name) => {
            await growToContent(page);
            await page.screenshot({ path: `${out}/${name}-${view}.png`, fullPage: true });
            await page.setViewportSize(viewport);
        };
        const open = async (path) => {
            await page.goto(`${base}/app/settings/security${path}`);
            await page.waitForSelector('h1');
        };
        await open('');
        await shot('security-cards');
        await open('/factors');
        await shot('security-factors');
        const dialog = async (name, open) => {
            await open();
            await page.waitForSelector('[role=dialog], [role=alertdialog]');
            await page.waitForTimeout(500);
            await shot(name);
            await page.keyboard.press('Escape');
            await page.waitForTimeout(400);
        };
        await dialog('security-factors-authenticator-dialog', () =>
            page.getByRole('button', { name: 'Set up' }).nth(0).click(),
        );
        // A wrong code is said in its dialog (the server answers 422).
        await page.getByRole('button', { name: 'Set up' }).nth(0).click();
        await page.waitForSelector('[role=dialog]');
        await page
            .getByRole('dialog')
            .getByLabel(/Code from the app/)
            .fill('000000');
        await page.getByRole('dialog').getByRole('button', { name: 'Turn on' }).click();
        await page.waitForTimeout(1200);
        await shot('security-factors-authenticator-dialog-failed');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
        await dialog('security-factors-email-code-dialog', () =>
            page.getByRole('button', { name: 'Set up' }).nth(1).click(),
        );
        await dialog('security-factors-passkey-dialog', () =>
            page
                .getByRole('button', { name: /Add passkey|Create passkey/ })
                .first()
                .click(),
        );
        await dialog('security-factors-email-link-dialog', () =>
            page.getByRole('button', { name: 'Set up' }).nth(2).click(),
        );
        // Turn the email link on, so that a second step is there to remove.
        {
            await page.getByRole('button', { name: 'Set up' }).nth(2).click();
            await page.getByRole('dialog').getByRole('button', { name: 'Turn on' }).click();
            await page.waitForTimeout(900);
            await open('/factors');
            await shot('security-factors-on');
            // Removing needs a recent verification, which a script cannot give (it is mailed): the page then says why (pictured above), and the button is off.
            const remove = page.getByRole('button', { name: 'Remove' }).first();
            if (await remove.isEnabled()) await dialog('security-factors-remove-dialog', () => remove.click());
        }
        // The state of a person who opened the link that was mailed to them.
        await page.goto(`${base}/app/settings/security/factors?link=pictured-token`);
        await page.waitForSelector('h1');
        await shot('security-factors-link-opened');
        await open('/sessions');
        await shot('security-sessions');
        await open('/apps');
        await shot('security-apps');
        await open('/tokens');
        if ((await page.getByText('No API tokens yet').count()) > 0) {
            await shot('security-tokens-empty');
            await page.getByRole('button', { name: 'Create API token' }).click();
        } else await page.getByRole('button', { name: 'Create API token' }).first().click();
        await page.waitForSelector('[role=dialog]');
        await shot('security-token-dialog');
        await page.getByLabel('Token name').fill(`Picture token ${view}`);
        await page.getByRole('dialog').getByRole('button', { name: 'Create API token' }).click();
        await page.waitForSelector('text=Your new token');
        await page.waitForTimeout(900);
        await shot('security-token-secret-dialog');
        await page.getByRole('button', { name: 'Done' }).click();
        await page.waitForTimeout(800);
        await shot('security-tokens');
        await page.getByRole('button', { name: 'Revoke' }).first().click();
        await page.waitForSelector('[role=alertdialog]');
        await page.waitForTimeout(800);
        await shot('security-token-revoke-dialog');
        await page.keyboard.press('Escape');
        for (const [name, path] of [
            ['settings', '/app/settings'],
            ['repository-connections', '/app/settings/repository-connections'],
            ['sign-in-settings', '/app/settings/sign-in'],
            ['users', '/app/settings/users'],
        ]) {
            await page.goto(`${base}${path}`);
            await page.waitForSelector('h1');
            await shot(name);
        }
        await page.close();
    }
} finally {
    await browser.close();
}
