/**
 * Applies app.json (and the environment) to everything that has to agree with it. Run by every npm script that builds, so a
 * person only ever edits app.json.
 *
 *   writes (generated, never committed):  shell.generated.json   read by the Gradle build
 *                                         capacitor.config.json  read by `cap sync`
 *                                         www/offline.html       the screen shown when the server cannot be reached
 *   rewrites (committed, kept in step):   android/app/src/main/AndroidManifest.xml  the app-link paths between its markers
 *                                         ios/Variant.xcconfig                      the app's ids, name, version and scheme
 *
 *   node scripts/configure.mjs --check     changes nothing; exits 1 when a committed file is out of step with app.json
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MOBILE_ROOT, resolveShell } from './shell.mjs';

const shell = resolveShell();
const check = process.argv.includes('--check');
const at = file => join(MOBILE_ROOT, file);
const stale = [];

function put(file, text, { committed = false } = {}) {
    if (committed) {
        if (!existsSync(at(file)) || readFileSync(at(file), 'utf8') !== text) {
            if (check) stale.push(file);
            else writeFileSync(at(file), text);
        }
    } else if (!check) writeFileSync(at(file), text);
}

put('shell.generated.json', `${JSON.stringify(shell, null, 4)}\n`);

put(
    'capacitor.config.json',
    `${JSON.stringify(
        {
            appId: shell.androidApplicationId,
            appName: shell.name,
            webDir: 'www',
            // The site is the app: nothing is bundled, and a server that cannot be reached shows www/offline.html.
            server: {
                url: shell.serverUrl,
                cleartext: shell.cleartext,
                allowNavigation: [new URL(shell.serverUrl).hostname],
                errorPath: 'offline.html',
            },
            android: { appendUserAgent: shell.userAgent.android, allowMixedContent: false },
            ios: { appendUserAgent: shell.userAgent.ios },
        },
        null,
        4,
    )}\n`,
);

put(
    'www/offline.html',
    readFileSync(at('offline.template.html'), 'utf8').replaceAll('__SERVER_URL__', shell.serverUrl).replaceAll('__APP_NAME__', shell.name.replace(/[<>&"']/g, '')),
);

// The app-link paths: one <data> per path, between the markers, so the manifest stays valid whatever app.json says.
const manifestFile = 'android/app/src/main/AndroidManifest.xml';
const manifest = readFileSync(at(manifestFile), 'utf8');
const region = /( *)<!-- app-links:paths:start -->\n[\s\S]*?\1<!-- app-links:paths:end -->/;
const indent = region.exec(manifest)?.[1];
if (indent === undefined) throw new Error(`${manifestFile} has lost its app-links:paths markers`);
const paths = shell.linkPaths.map(path => `${indent}<data android:pathPrefix="${path}" />`);
put(manifestFile, manifest.replace(region, [`${indent}<!-- app-links:paths:start -->`, ...paths, `${indent}<!-- app-links:paths:end -->`].join('\n')), { committed: true });

// iOS reads its identity from build settings; Info.plist, the entitlements and the project name them.
put(
    'ios/Variant.xcconfig',
    [
        '// Written by scripts/configure.mjs from app.json (and APP_VARIANT). Do not edit.',
        `APP_BUNDLE_ID = ${shell.iosBundleId}`,
        `APP_DISPLAY_NAME = ${shell.name}`,
        `APP_SCHEME = ${shell.scheme}`,
        `APP_LINK_HOST = ${shell.linkHost}`,
        // The version of a build comes from ios/Version.generated.xcconfig (not committed), when there is one.
        'APP_VERSION = 0.0.0',
        'APP_FULL_VERSION = 0.0.0-dev',
        'APP_BUILD_NUMBER = 1',
        `APP_ENTITLEMENTS = App/${shell.push ? 'App.push.entitlements' : 'App.entitlements'}`,
        '#include? "Version.generated.xcconfig"',
        '',
    ].join('\n'),
    { committed: true },
);

// What differs per build, kept out of the committed file so a versioned build leaves the tree clean. The App Store takes at most
// three numbers as a version: the date; the counter of the day is in the build number.
put(
    'ios/Version.generated.xcconfig',
    [
        `APP_VERSION = ${shell.version === '0.0.0-dev' ? '0.0.0' : shell.version.split('.').slice(0, 3).join('.')}`,
        `APP_FULL_VERSION = ${shell.version}`,
        `APP_BUILD_NUMBER = ${shell.buildNumber}`,
        '',
    ].join('\n'),
);

if (stale.length > 0) {
    console.error(`out of step with app.json (run \`npm run configure\`): ${stale.join(', ')}`);
    process.exit(1);
}
console.log(`${shell.name} (${shell.variant}): ${shell.androidApplicationId} / ${shell.iosBundleId}, ${shell.serverUrl}, version ${shell.version} (${shell.buildNumber})`);
