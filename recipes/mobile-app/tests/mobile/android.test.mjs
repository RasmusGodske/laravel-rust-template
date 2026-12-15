import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { MOBILE, read, readJson } from './helpers.mjs';

const MAIN_MANIFEST = 'android/app/src/main/AndroidManifest.xml';

test('a release build never allows cleartext; the debug build allows it to localhost only', () => {
    const main = read(MAIN_MANIFEST);
    assert.doesNotMatch(main, /usesCleartextTraffic/);
    assert.doesNotMatch(main, /networkSecurityConfig/);

    const debug = read('android/app/src/debug/AndroidManifest.xml');
    assert.match(debug, /android:usesCleartextTraffic="true"/);
    assert.match(debug, /@xml\/network_security_config_debug/);

    const config = read('android/app/src/debug/res/xml/network_security_config_debug.xml');
    assert.match(config, /<base-config cleartextTrafficPermitted="false"/);
    const allowed = [...config.matchAll(/<domain includeSubdomains="false">([^<]+)<\/domain>/g)]
        .map((match) => match[1])
        .sort();
    assert.deepEqual(allowed, ['10.0.2.2', 'localhost']);
});

test('the app links open the app for the server host and the paths in app.json, and the sign-in scheme is the app scheme', () => {
    const main = read(MAIN_MANIFEST);
    const verified = main.match(/<intent-filter android:autoVerify="true">[\s\S]*?<\/intent-filter>/)?.[0] ?? '';
    assert.match(verified, /android:scheme="https" android:host="\$\{linkHost\}"/);
    const paths = [...verified.matchAll(/android:pathPrefix="([^"]+)"/g)].map((match) => match[1]);
    assert.deepEqual(paths, readJson('app.json').linkPaths);

    assert.match(main, /<data android:scheme="\$\{appScheme\}" \/>/);
    const gradle = read('android/app/build.gradle');
    assert.match(gradle, /linkHost: shell\.linkHost/);
    assert.match(gradle, /appScheme: shell\.scheme/);
});

test('the application id, name and version come from the generated config, never from the gradle file', () => {
    const gradle = read('android/app/build.gradle');
    assert.match(gradle, /applicationId shell\.androidApplicationId/);
    assert.match(gradle, /versionCode shell\.buildNumber/);
    assert.match(gradle, /versionName shell\.version/);
    assert.match(gradle, /resValue "string", "app_name", shell\.name/);
    assert.doesNotMatch(gradle, /applicationId "/);
});

test('release signing comes from the environment, and a release without it fails in one clear line', () => {
    const gradle = read('android/app/build.gradle');
    for (const name of [
        'ANDROID_KEYSTORE_PATH',
        'ANDROID_KEYSTORE_PASSWORD',
        'ANDROID_KEY_ALIAS',
        'ANDROID_KEY_PASSWORD',
    ]) {
        assert.ok(gradle.includes(`System.getenv('${name}')`), `${name} is not read`);
    }
    assert.match(gradle, /Release signing credentials missing/);
    assert.match(
        gradle,
        /project\.hasProperty\('android\.injected\.signing\.store\.file'\)/,
        'CI may pass the signing on the command line',
    );
    assert.doesNotMatch(gradle, /storePassword ['"]/);
});

test('the build applies the Firebase plugin only when the Firebase file is there, so a build without it still compiles', () => {
    const gradle = read('android/app/build.gradle');
    assert.match(gradle, /if \(file\('google-services\.json'\)\.exists\(\)/);
    assert.match(read('android/.gitignore') + read('.gitignore'), /google-services\.json/);
});

test('Firebase is never asked for a token when the app has no Firebase file', () => {
    const plugin = read('android/app/src/main/java/app/shell/AppShellPlugin.java');
    const guard = plugin.indexOf('if (!firebaseConfigured())');
    const ask = plugin.indexOf('FirebaseMessaging.getInstance()');
    assert.ok(
        guard !== -1 && ask > guard,
        'getPushToken must check firebaseConfigured() before FirebaseMessaging.getInstance()',
    );
});

test('the sign-in key is encrypted by a Keystore key that needs the person present for every use', () => {
    const store = read('android/app/src/main/java/app/shell/SignInKeyStore.java');
    assert.match(store, /setUserAuthenticationRequired\(true\)/);
    assert.match(store, /setInvalidatedByBiometricEnrollment\(true\)/);
    assert.match(store, /AUTH_BIOMETRIC_STRONG/);
    assert.match(store, /"AndroidKeyStore"/);

    const plugin = read('android/app/src/main/java/app/shell/AppShellPlugin.java');
    assert.match(plugin, /new BiometricPrompt\.CryptoObject\(cipher\)/);
    assert.match(plugin, /BIOMETRIC_STRONG/);
});

test('a push can open only a path on the shell’s own server (the Java check, compiled and run)', (t) => {
    try {
        execFileSync('javac', ['-version'], { stdio: 'pipe' });
    } catch {
        return t.skip('no JDK on this machine');
    }
    const directory = mkdtempSync(join(tmpdir(), 'origin-'));
    const cases = [
        ['/mobile/app/cars?page=2', '/mobile/app/cars?page=2'],
        ['https://app.example.com/mobile/app/cars', '/mobile/app/cars'],
        ['https://app.example.com:443/x', '/x'],
        ['https://APP.example.com/x', '/x'],
        ['https://app.example.com', '/'],
        ['//evil.example.org/x', null],
        ['/\\evil.example.org/x', null],
        ['https://evil.example.org/x', null],
        ['https://app.example.com.evil.example.org/x', null],
        ['http://app.example.com/x', null],
        ['https://app.example.com:8443/x', null],
        ['https://user@evil.example.org/x', null],
        ['javascript:alert(1)', null],
        ['exampleapp://handoff/abc', null],
        ['mobile/app/cars', null],
        ['', null],
        [null, null],
    ];
    const lines = cases
        .map(([input, expected]) => `check(${JSON.stringify(input)}, ${JSON.stringify(expected)});`)
        .join('\n        ');
    writeFileSync(
        join(directory, 'Check.java'),
        `package app.shell;
public class Check {
    static int failures = 0;
    static void check(String input, String expected) {
        String actual = ServerOrigin.pathOf(input, "https://app.example.com");
        if (expected == null ? actual != null : !expected.equals(actual)) { failures++; System.out.println("FAIL " + input + " -> " + actual + ", wanted " + expected); }
    }
    public static void main(String[] args) {
        ${lines}
        System.exit(failures);
    }
}`,
    );
    execFileSync(
        'javac',
        [
            '-d',
            directory,
            `${MOBILE}android/app/src/main/java/app/shell/ServerOrigin.java`,
            join(directory, 'Check.java'),
        ],
        { stdio: 'pipe' },
    );
    execFileSync('java', ['-cp', directory, 'app.shell.Check'], { stdio: 'pipe' });
});
