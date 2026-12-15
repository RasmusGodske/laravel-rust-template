import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { MOBILE, read } from './helpers.mjs';

const PROJECT = 'ios/App/App.xcodeproj/project.pbxproj';

test('the Xcode project builds the shell’s own files and reads its identity from Variant.xcconfig', () => {
    const project = read(PROJECT);
    for (const file of ['AppShellPlugin.swift', 'AppShellViewController.swift']) {
        assert.ok(existsSync(`${MOBILE}ios/App/App/${file}`), `${file} is missing`);
        assert.match(project, new RegExp(`${file} in Sources`), `${file} is not compiled`);
    }
    for (const file of ['App.entitlements', 'App.push.entitlements']) {
        assert.ok(existsSync(`${MOBILE}ios/App/App/${file}`));
        assert.ok(project.includes(`path = ${file}`), `${file} is not in the project`);
    }
    assert.match(project, /name = Variant\.xcconfig; path = \.\.\/Variant\.xcconfig/);
    assert.match(project, /PRODUCT_BUNDLE_IDENTIFIER = "\$\(APP_BUNDLE_ID\)"/);
    assert.match(project, /CODE_SIGN_ENTITLEMENTS = "\$\(APP_ENTITLEMENTS\)"/);
    assert.match(project, /MARKETING_VERSION = "\$\(APP_VERSION\)"/);
    assert.match(project, /CURRENT_PROJECT_VERSION = "\$\(APP_BUILD_NUMBER\)"/);
    assert.doesNotMatch(project, /PRODUCT_BUNDLE_IDENTIFIER = com\./);
});

test('the scene opens the shell’s view controller, which registers the AppShell plugin', () => {
    assert.match(read('ios/App/App/SceneDelegate.swift'), /AppShellViewController\(\)/);
    assert.match(read('ios/App/App/AppShellViewController.swift'), /registerPluginInstance\(AppShellPlugin\(\)\)/);
    assert.match(read('ios/App/App/Base.lproj/Main.storyboard'), /customClass="AppShellViewController"/);
});

test('Info.plist takes the name, scheme and version from build settings and asks for Face ID with a reason', () => {
    const plist = read('ios/App/App/Info.plist');
    for (const setting of ['APP_DISPLAY_NAME', 'APP_SCHEME', 'APP_FULL_VERSION']) {
        assert.ok(plist.includes(`$(${setting})`), `${setting} is not used`);
    }
    assert.match(plist, /NSFaceIDUsageDescription/);
    assert.doesNotMatch(plist, /com\.example/);
});

test('the entitlements carry the app links; only the push file has the push capability', () => {
    const plain = read('ios/App/App/App.entitlements');
    const push = read('ios/App/App/App.push.entitlements');
    for (const entitlements of [plain, push]) assert.match(entitlements, /applinks:\$\(APP_LINK_HOST\)/);
    assert.doesNotMatch(plain, /aps-environment/);
    assert.match(push, /aps-environment/);
});

test('the Keychain item needs the enrolled biometrics, stays on this phone and is never read without a prompt', () => {
    const plugin = read('ios/App/App/AppShellPlugin.swift');
    assert.match(plugin, /\.biometryCurrentSet/);
    assert.match(plugin, /kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly/);
    assert.match(plugin, /kSecAttrAccessControl: access/);
    assert.match(plugin, /kSecUseAuthenticationContext/);
});

test('the App Store export options hold only markers, never a team id or a profile name', () => {
    const options = read('ios/ExportOptions.plist');
    for (const marker of ['__TEAM_ID__', '__BUNDLE_ID__', '__PROVISIONING_PROFILE__'])
        assert.ok(options.includes(marker));
});

test('push goes through Firebase like Android: the SDK is pinned exactly, started only with its file, and given Apple’s token', () => {
    const project = read(PROJECT);
    assert.match(project, /repositoryURL = "https:\/\/github\.com\/firebase\/firebase-ios-sdk"/);
    assert.match(project, /kind = exactVersion;\s+version = \d+\.\d+\.\d+;/);
    for (const product of ['FirebaseCore', 'FirebaseMessaging'])
        assert.match(project, new RegExp(`productName = ${product};`));
    assert.match(project, /GoogleService-Info\.plist/);

    const delegate = read('ios/App/App/AppDelegate.swift');
    const configure = delegate.indexOf('FirebaseApp.configure()');
    const guard = delegate.indexOf('Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist") != nil');
    assert.ok(guard !== -1 && configure > guard, 'Firebase must start only when the plist is in the app');

    const plugin = read('ios/App/App/AppShellPlugin.swift');
    assert.match(plugin, /FirebaseApp\.app\(\) != nil/);
    assert.match(plugin, /Messaging\.messaging\(\)\.apnsToken = data/);
    assert.match(plugin, /Messaging\.messaging\(\)\.token \{/);
    assert.match(read('ios/App/App/Info.plist'), /<key>FirebaseAppDelegateProxyEnabled<\/key>\s*<false\/>/);
});

test('every Firebase call of the plugin sits behind the “is Firebase started” guard', () => {
    const plugin = read('ios/App/App/AppShellPlugin.swift');
    const getPushToken = plugin.slice(
        plugin.indexOf('@objc func getPushToken'),
        plugin.indexOf('@objc private func didRegister'),
    );
    assert.ok(getPushToken.indexOf('guard pushEnabled') < getPushToken.indexOf('resolveFirebaseToken'));
    assert.ok(plugin.slice(plugin.indexOf('@objc private func didRegister')).indexOf('guard pushEnabled') < 120);
});
