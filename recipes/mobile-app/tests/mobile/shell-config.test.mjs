import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { REPOSITORY, MOBILE, readJson, shellFor } from './helpers.mjs';

test('the production app is what app.json says', async () => {
    const app = readJson('app.json');
    const shell = await shellFor();

    assert.equal(shell.variant, 'production');
    assert.equal(shell.androidApplicationId, app.androidApplicationId);
    assert.equal(shell.iosBundleId, app.iosBundleId);
    assert.equal(shell.linkHost, new URL(app.serverUrl).hostname);
    assert.equal(shell.userAgent.android, 'AppShell/0.0.0-dev (android)');
    assert.equal(shell.userAgent.ios, 'AppShell/0.0.0-dev (ios)');
});

test('the staging app has its own name, ids and scheme, and says so in the User-Agent', { skip: !existsSync(`${MOBILE}app.staging.json`) && 'no staging app: mobile/app.staging.json is not there' }, async () => {
    const production = await shellFor();
    const staging = await shellFor({ APP_VARIANT: 'staging' });

    for (const field of ['name', 'androidApplicationId', 'iosBundleId', 'scheme', 'serverUrl']) {
        assert.notEqual(staging[field], production[field], `${field} is shared with the real app`);
    }
    assert.equal(staging.environment, 'staging');
    assert.match(staging.userAgent.android, /^AppShell\/\S+ \(android; staging\)$/);
    assert.match(staging.userAgent.ios, /^AppShell\/\S+ \(ios; staging\)$/);
});

test('an unknown variant is refused', async () => {
    await assert.rejects(shellFor({ APP_VARIANT: 'beta' }), /APP_VARIANT/);
});

test('the server must be https; a debug build may use http://localhost, and only then allows cleartext', async () => {
    await assert.rejects(shellFor({ MOBILE_SERVER_URL: 'http://example.org/mobile' }), /https/);
    await assert.rejects(shellFor({ MOBILE_SERVER_URL: 'http://localhost.example.org/mobile' }), /https/);

    const dev = await shellFor({ MOBILE_SERVER_URL: 'http://localhost:8000/mobile' });
    assert.equal(dev.cleartext, true);
    assert.equal(dev.serverOrigin, 'http://localhost:8000');
    assert.equal((await shellFor()).cleartext, false);
});

test('the version and the store build number come from SHELL_VERSION, by the template rule', async () => {
    const shell = await shellFor({ SHELL_VERSION: '2026.12.14.2' });
    assert.equal(shell.version, '2026.12.14.2');
    assert.equal(shell.buildNumber, 26121402);
    assert.equal(shell.userAgent.android, 'AppShell/2026.12.14.2 (android)');

    await assert.rejects(shellFor({ SHELL_VERSION: 'v1' }), /calendar version/);
    await assert.rejects(shellFor({ SHELL_VERSION: '2026.12.14.100' }), /99 releases/);
    await assert.rejects(shellFor({ SHELL_BUILD_NUMBER: 'abc' }), /SHELL_BUILD_NUMBER/);
    assert.equal((await shellFor({ SHELL_VERSION: '2026.12.14.2', SHELL_BUILD_NUMBER: '77' })).buildNumber, 77);
    assert.equal(
        (await shellFor({ SHELL_VERSION: '2026.12.14.2', BUILD_NUMBER: '78' })).buildNumber,
        78,
        'BUILD_NUMBER is an alias',
    );
    assert.equal((await shellFor({ SHELL_BUILD_NUMBER: '5', BUILD_NUMBER: '6' })).buildNumber, 5);
});

test("the build number is the one the template's release tooling prints", async (t) => {
    const script = `${REPOSITORY}harness/release/version.mjs`;
    if (!existsSync(script)) return t.skip('no harness/release/version.mjs in this checkout');
    for (const version of ['2026.12.14.2', '2027.01.02.11']) {
        const printed = execFileSync('node', [script, 'build-number', version], { encoding: 'utf8' }).trim();
        assert.equal(String((await shellFor({ SHELL_VERSION: version })).buildNumber), printed);
    }
});

test('what is committed agrees with app.json: `configure --check` finds nothing out of step', () => {
    execFileSync('node', [`${MOBILE}scripts/configure.mjs`, '--check'], { cwd: MOBILE, stdio: 'pipe' });
});

test('the app keeps no secret file in the repository', () => {
    const tracked = execFileSync('git', ['ls-files', 'mobile'], { cwd: REPOSITORY, encoding: 'utf8' })
        .split('\n')
        .filter(Boolean);
    const forbidden = tracked.filter((file) =>
        /\.(jks|keystore|p8|p12|mobileprovision)$|google-services\.json$|GoogleService-Info\.plist$|local\.properties$/.test(
            file,
        ),
    );
    assert.deepEqual(forbidden, []);
});

test('package.json pins every dependency exactly and has the scripts the workflows call', () => {
    const manifest = readJson('package.json');
    for (const [name, version] of Object.entries({ ...manifest.dependencies, ...manifest.devDependencies })) {
        assert.match(version, /^\d+\.\d+\.\d+$/, `${name} is not pinned exactly`);
    }
    for (const script of ['sync', 'android:debug', 'android:bundle', 'ios:configure', 'test']) {
        assert.ok(manifest.scripts[script], `npm run ${script} is missing`);
    }
});
