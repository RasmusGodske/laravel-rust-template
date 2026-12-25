#!/usr/bin/env node
/**
 * The pictures of the Security dialogs that need a second step and a connected app to exist, and of the pages the change touched in passing:
 *
 *   node harness/dev/security-pictures-seeded.mjs docs/ux/2026-12-24-security-split mobile
 *
 * A passkey cannot be made without a device and a code is mailed, so the rows are put in the dev database (psql, `DATABASE_URL`), and the session is
 * marked as proven twice so that changing a second step is allowed; then once, so that the page asks to verify. Dev data only: run `npm run dev:reset` after.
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
const only = process.argv[3];
mkdirSync(out, { recursive: true });
const base = process.env.APP_URL ?? 'http://localhost:8000';
const database = process.env.DATABASE_URL ?? 'postgres://app@127.0.0.1:5433/app';
const sql = (text) => execFileSync('psql', [database, '-q', '-c', text], { encoding: 'utf8' });
const { chromium } = playwright();
const browser = await chromium.launch();
try {
    for (const [view, viewport] of [
        ['mobile', { width: 390, height: 844 }],
        ['desktop', { width: 1280, height: 800 }],
    ].filter(([name]) => !only || name === only)) {
        const page = await browser.newPage({ viewport });
        await page.goto(`${base}/auth/sign-in`);
        await page.getByLabel(/Email/).first().fill('admin@example.com');
        await page
            .getByLabel(/Password/)
            .first()
            .fill(process.env.DEV_PASSWORD ?? 'dev-password-1234');
        await page.getByRole('button', { name: 'Sign in' }).click();
        await page.waitForURL(/\/app/);
        const admin = "(select id from users where email = 'admin@example.com')";
        sql(`insert into factors (id, user_id, kind, name, created_at, updated_at) values
            (gen_random_uuid(), ${admin}, 'passkey', 'Work laptop', now(), now()),
            (gen_random_uuid(), ${admin}, 'authenticator_code', 'Authenticator app', now(), now())`);
        sql(`insert into mcp_apps (id, user_id, client_id, name, access_hash, access_expires_at, refresh_hash, refresh_expires_at, created_at, updated_at)
            values (gen_random_uuid(), ${admin}, gen_random_uuid(), 'Claude Code', md5(random()::text), now() + interval '1 day', md5(random()::text), now() + interval '30 days', now(), now())`);
        const prove = (count) => sql(`update user_sessions set factors_proven = ${count} where user_id = ${admin}`);
        const shot = async (name) => {
            await growToContent(page);
            await page.screenshot({ path: `${out}/${name}-${view}.png`, fullPage: true });
            await page.setViewportSize(viewport);
        };
        const open = async (path) => {
            await page.goto(`${base}${path}`);
            await page.waitForSelector('h1');
        };
        const dialog = async (name, click) => {
            await click();
            await page.waitForSelector('[role=dialog], [role=alertdialog]');
            await page.waitForTimeout(600);
            await shot(name);
            await page.keyboard.press('Escape');
            await page.waitForTimeout(400);
        };
        // A way to sign in has one Actions menu on its row: open the first and choose.
        const chooseFromTheMenu = async (name) => {
            await page.getByRole('button', { name: 'Actions' }).first().click();
            await page.getByRole('menuitem', { name }).click();
        };
        prove(2);
        await open('/app/settings/security/factors');
        await shot('security-factors-set-up');
        await dialog('security-factors-rename-dialog', () => chooseFromTheMenu('Rename'));
        await dialog('security-factors-remove-dialog', () => chooseFromTheMenu('Remove'));
        await open('/app/settings/security/apps');
        await shot('security-apps-connected');
        await dialog('security-apps-disconnect-dialog', () =>
            page.getByRole('button', { name: 'Disconnect' }).first().click(),
        );
        prove(1);
        await open('/app/settings/security/factors');
        await shot('security-factors-verify-first');
        await dialog('security-factors-enter-a-code-dialog', () =>
            page.getByRole('button', { name: 'Enter a code' }).first().click(),
        );
        for (const [name, path] of [
            ['activity', '/app/settings/users'],
            ['projects', '/app/projects'],
            ['artifacts', '/app/artifacts'],
        ]) {
            await open(path);
            if (name === 'activity') {
                await page.getByRole('button', { name: 'Actions' }).first().click();
                await page.getByRole('menuitem', { name: /Activity/ }).click();
                await page.waitForSelector('h1');
            }
            await shot(name);
        }
        await page.close();
    }
} finally {
    await browser.close();
}
