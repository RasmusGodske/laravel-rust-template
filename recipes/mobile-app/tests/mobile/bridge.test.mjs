import assert from 'node:assert/strict';
import { test } from 'node:test';
import { read } from './helpers.mjs';

/** The contract the page is written against: `window.Capacitor.Plugins.AppShell`, the same on both phones. */
const METHODS = [
    'getInfo',
    'saveSignInKey',
    'readSignInKey',
    'clearSignInKey',
    'requestPushPermission',
    'getPushToken',
];
const EVENTS = ['pushOpened', 'pushReceived'];

const android = () => read('android/app/src/main/java/app/shell/AppShellPlugin.java');
const ios = () => read('ios/App/App/AppShellPlugin.swift');

test('the plugin is named AppShell on both phones', () => {
    assert.match(android(), /name = "AppShell"/);
    assert.match(ios(), /jsName = "AppShell"/);
    assert.match(
        read('android/app/src/main/java/app/shell/MainActivity.java'),
        /registerPlugin\(AppShellPlugin\.class\)/,
    );
});

test('every method of the contract exists on both phones', () => {
    for (const method of METHODS) {
        assert.match(android(), new RegExp(`@PluginMethod\\s+public void ${method}\\(`), `Android lacks ${method}`);
        assert.match(ios(), new RegExp(`CAPPluginMethod\\(name: "${method}"`), `iOS does not declare ${method}`);
        assert.match(ios(), new RegExp(`@objc func ${method}\\(`), `iOS does not implement ${method}`);
    }
});

test('getPushToken answers with Firebase’s token on both phones, and with null when the app has no Firebase file', () => {
    assert.match(android(), /FirebaseMessaging\.getInstance\(\)\.getToken\(\)/);
    assert.match(ios(), /Messaging\.messaging\(\)\.token \{/);
    assert.match(android(), /result\.put\("token", JSObject\.NULL\)/);
    assert.match(ios(), /call\.resolve\(\["token": NSNull\(\)\]\)/);
});

test('both events are sent on both phones, kept until the page listens', () => {
    for (const event of EVENTS) {
        assert.ok(android().includes(`"${event}"`), `Android never sends ${event}`);
        assert.ok(ios().includes(`"${event}"`), `iOS never sends ${event}`);
    }
    assert.match(android(), /notifyListeners\("pushOpened", event, true\)/);
    assert.match(ios(), /notifyListeners\("pushOpened", data: \["url": path\], retainUntilConsumed: true\)/);
});

test('getInfo answers with the same four fields on both phones', () => {
    for (const field of ['version', 'platform', 'biometricAvailable', 'pushConfigured']) {
        assert.ok(android().includes(`"${field}"`), `Android getInfo lacks ${field}`);
        assert.ok(ios().includes(`"${field}"`), `iOS getInfo lacks ${field}`);
    }
    assert.match(android(), /"platform", "android"/);
    assert.match(ios(), /"platform": "ios"/);
});

test('the sign-in key comes back as { key: null } when there is none or the person cancels', () => {
    assert.match(android(), /result\.put\("key", key == null \? JSObject\.NULL : key\)/);
    assert.match(ios(), /call\.resolve\(\["key": NSNull\(\)\]\)/);
});

test('the User-Agent token names the shell, its version and the platform, and staging says so', () => {
    const shell = read('scripts/shell.mjs');
    assert.match(shell, /`AppShell\/\$\{version\} \(\$\{platform\}\$\{variant === 'staging' \? '; staging' : ''\}\)`/);
    assert.match(read('scripts/configure.mjs'), /appendUserAgent: shell\.userAgent\.android/);
    assert.match(read('scripts/configure.mjs'), /appendUserAgent: shell\.userAgent\.ios/);
});

test('a push address is checked against the server on both phones before it is handed to the page', () => {
    assert.match(read('android/app/src/main/java/app/shell/ServerOrigin.java'), /startsWith\("\/\/"\)/);
    assert.match(ios(), /raw\.hasPrefix\("\/\/"\)/);
    assert.match(android(), /ServerOrigin\.pathOf\(/);
    assert.match(ios(), /ServerOrigin\.path\(of:/);
});

test('the site is the app: the config loads the server, bundles nothing, and shows the offline page when it cannot be reached', () => {
    const configure = read('scripts/configure.mjs');
    assert.match(configure, /url: shell\.serverUrl/);
    assert.match(configure, /errorPath: 'offline\.html'/);
    assert.match(configure, /allowNavigation: \[new URL\(shell\.serverUrl\)\.hostname\]/);
    const offline = read('offline.template.html');
    assert.match(offline, /id="retry"/);
    assert.match(offline, /__SERVER_URL__/);
});
