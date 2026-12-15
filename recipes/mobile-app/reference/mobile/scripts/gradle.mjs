/** Runs a Gradle task of android/ and says where the result is. `node scripts/gradle.mjs assembleDebug|bundleRelease [gradle options]` */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MOBILE_ROOT } from './shell.mjs';

const [task, ...options] = process.argv.slice(2);
if (!task) {
    console.error('usage: node scripts/gradle.mjs <task> [options]');
    process.exit(2);
}
const android = join(MOBILE_ROOT, 'android');
const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
if (!sdk) {
    console.error('ANDROID_HOME is not set: the Android SDK is a tool the dev container or the runner has to provide (recipes/mobile-app/README.md, "Tools").');
    process.exit(1);
}
// Gradle finds the SDK here; the file is machine-specific and ignored by git.
writeFileSync(join(android, 'local.properties'), `sdk.dir=${sdk}\n`);

const result = spawnSync('./gradlew', [task, '--console=plain', ...options], { cwd: android, stdio: 'inherit' });
if (result.status !== 0) process.exit(result.status ?? 1);

const outputs = task.startsWith('bundle') ? 'app/build/outputs/bundle' : 'app/build/outputs/apk';
const found = [];
const walk = dir => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) walk(join(dir, entry.name));
        else if (/\.(apk|aab)$/.test(entry.name)) found.push(join(dir, entry.name));
    }
};
walk(join(android, outputs));
console.log(found.map(file => `built: ${file}`).join('\n'));
