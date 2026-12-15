/**
 * What the shell is, worked out from app.json, the staging override and the environment. Used by configure.mjs and by the
 * tests; it writes nothing.
 *
 *   APP_VARIANT=staging     the staging app: app.staging.json laid over app.json
 *   MOBILE_SERVER_URL       the server a debug build loads (https, or http://localhost for the dev server)
 *   SHELL_VERSION           the build's version, a calendar version such as 2026.12.14.2 (else 0.0.0-dev)
 *   SHELL_BUILD_NUMBER      the store's build number (BUILD_NUMBER is an alias); else derived from SHELL_VERSION (same rule as harness/release/version.mjs), else 1
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MOBILE_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const REQUIRED = ['name', 'slug', 'androidApplicationId', 'iosBundleId', 'scheme', 'serverUrl', 'environment'];
const PACKAGE_ID = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
const BUNDLE_ID = /^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
const SCHEME = /^[a-z][a-z0-9+.-]*$/;
const CALENDAR_VERSION = /^(\d{4})\.(\d{2})\.(\d{2})\.(\d+)$/;

/** The store build number of a calendar version: YYMMDDNN. The same rule as `node harness/release/version.mjs build-number`. */
export function buildNumberOf(version) {
    const match = CALENDAR_VERSION.exec(version);
    if (!match) throw new Error(`SHELL_VERSION must be a calendar version such as 2026.12.14.2; got "${version}"`);
    const [, year, month, day, counter] = match;
    if (Number(counter) > 99) throw new Error(`more than 99 releases in one day (${version}) would break the order of build numbers`);
    return Number(`${year.slice(2)}${month}${day}${counter.padStart(2, '0')}`);
}

export function readJson(file) {
    return JSON.parse(readFileSync(join(MOBILE_ROOT, file), 'utf8'));
}

export function resolveShell(env = process.env) {
    const base = readJson('app.json');
    const variant = env.APP_VARIANT ?? 'production';
    let app = base;
    if (variant === 'staging') {
        if (!existsSync(join(MOBILE_ROOT, 'app.staging.json'))) throw new Error('APP_VARIANT=staging needs mobile/app.staging.json');
        app = { ...base, ...readJson('app.staging.json') };
        for (const field of ['name', 'androidApplicationId', 'iosBundleId', 'scheme']) {
            if (app[field] === base[field]) throw new Error(`the staging app must have its own ${field}, or it replaces the real app on a phone`);
        }
    } else if (variant !== 'production') {
        throw new Error(`APP_VARIANT must be unset or "staging"; got "${variant}"`);
    }

    for (const field of REQUIRED) if (typeof app[field] !== 'string' || app[field].trim() === '') throw new Error(`app.json: "${field}" is required`);
    if (!PACKAGE_ID.test(app.androidApplicationId)) throw new Error(`app.json: androidApplicationId "${app.androidApplicationId}" is not a package name like com.example.app`);
    if (!BUNDLE_ID.test(app.iosBundleId)) throw new Error(`app.json: iosBundleId "${app.iosBundleId}" is not a bundle id like com.example.app`);
    if (!SCHEME.test(app.scheme)) throw new Error(`app.json: scheme "${app.scheme}" must be lowercase letters and digits`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(app.slug)) throw new Error(`app.json: slug "${app.slug}" must be kebab-case`);
    const linkPaths = app.linkPaths ?? [];
    if (!Array.isArray(linkPaths) || linkPaths.some(path => typeof path !== 'string' || !path.startsWith('/'))) throw new Error('app.json: linkPaths is a list of paths that start with /');

    const serverUrl = env.MOBILE_SERVER_URL ?? app.serverUrl;
    const server = new URL(serverUrl);
    const localDevServer = server.protocol === 'http:' && server.hostname === 'localhost';
    if (server.protocol !== 'https:' && !localDevServer) throw new Error(`the server must be https, or http://localhost for a debug build; got ${serverUrl}`);
    const linkHost = new URL(app.serverUrl).hostname;
    if (new URL(app.serverUrl).protocol !== 'https:') throw new Error(`app.json: serverUrl must be https; got ${app.serverUrl}`);

    const version = env.SHELL_VERSION || '0.0.0-dev';
    const givenNumber = env.SHELL_BUILD_NUMBER || env.BUILD_NUMBER;
    const buildNumber = givenNumber ? Number(givenNumber) : env.SHELL_VERSION ? buildNumberOf(env.SHELL_VERSION) : 1;
    if (!Number.isInteger(buildNumber) || buildNumber < 1 || buildNumber > 2100000000) throw new Error(`SHELL_BUILD_NUMBER must be a positive integer; got "${givenNumber}"`);
    if (env.SHELL_VERSION && !CALENDAR_VERSION.test(env.SHELL_VERSION)) throw new Error(`SHELL_VERSION must be a calendar version such as 2026.12.14.2; got "${env.SHELL_VERSION}"`);

    // The token the server reads from the User-Agent: AppShell/<version> (<platform>[; staging]).
    const userAgent = platform => `AppShell/${version} (${platform}${variant === 'staging' ? '; staging' : ''})`;

    return {
        name: app.name,
        slug: app.slug,
        androidApplicationId: app.androidApplicationId,
        iosBundleId: app.iosBundleId,
        scheme: app.scheme,
        environment: app.environment,
        variant,
        serverUrl,
        serverOrigin: server.origin,
        linkHost,
        linkPaths,
        push: app.push === true,
        cleartext: localDevServer,
        version,
        buildNumber,
        userAgent: { android: userAgent('android'), ios: userAgent('ios') },
    };
}
