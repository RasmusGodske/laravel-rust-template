/**
 * After an iOS build: reads the built app's Info.plist and fails when it is not the app this run meant to build, so a build that
 * picked up the other app (production against staging) stops before anything is uploaded. Needs `plutil`, so macOS only.
 *
 *   node scripts/check-ios-variant.mjs <path to the built App.app/Info.plist>     (APP_VARIANT, SHELL_VERSION as for the build)
 */
import { execFileSync } from 'node:child_process';
import { resolveShell } from './shell.mjs';

const plist = process.argv[2];
if (!plist) {
    console.error('usage: node scripts/check-ios-variant.mjs <Info.plist>');
    process.exit(2);
}
const shell = resolveShell();
const built = JSON.parse(execFileSync('plutil', ['-convert', 'json', '-o', '-', plist], { encoding: 'utf8' }));
const expected = {
    CFBundleIdentifier: shell.iosBundleId,
    CFBundleDisplayName: shell.name,
    AppShellVersion: shell.version,
    CFBundleVersion: String(shell.buildNumber),
};
const wrong = Object.entries(expected).filter(([key, value]) => built[key] !== value);
if (wrong.length > 0) {
    for (const [key, value] of wrong) console.error(`${key}: the build has "${built[key]}", this run meant "${value}"`);
    process.exit(1);
}
console.log(`${shell.name} (${shell.variant}) ${shell.version} is what was built`);
