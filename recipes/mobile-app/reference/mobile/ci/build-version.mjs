// The version and the store build number of one CI build of the app, in the template's own scheme (docs/versioning.md):
// a calendar version YYYY.MM.DD.N and the integer `node harness/release/version.mjs build-number <version>` makes of it,
// which rises with every build and fits what both stores accept.
//
//   COUNTER=3 node mobile/ci/build-version.mjs        prints SHELL_VERSION=... and SHELL_BUILD_NUMBER=... (append to $GITHUB_ENV)
//
// N is how many builds of this workflow ran today (UTC), this one included: the workflow counts them from the GitHub API
// (see the "Version" step) and passes the number in COUNTER. A run started on a tag that is already a calendar version
// (a release of the template) builds exactly that version.
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = /^\d{4}\.\d{2}\.\d{2}\.\d+$/;

export function versionFor({ now = new Date(), counter, ref = '', refType = '' }) {
    if (refType === 'tag' && VERSION.test(ref)) return ref;
    const day = now.toISOString().slice(0, 10).replaceAll('-', '.');
    const n = Number(counter);
    if (!Number.isInteger(n) || n < 1 || n > 99)
        throw new Error(`COUNTER must be a whole number from 1 to 99 (the builds of today so far), got "${counter}"`);
    return `${day}.${n}`;
}

export function buildNumberOf(version, root) {
    return execFileSync('node', [join(root, 'harness/release/version.mjs'), 'build-number', version], {
        encoding: 'utf8',
    }).trim();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
    const version = versionFor({
        counter: process.env.COUNTER,
        ref: process.env.GITHUB_REF_NAME,
        refType: process.env.GITHUB_REF_TYPE,
    });
    console.log(`SHELL_VERSION=${version}`);
    // An iPhone app's version string has at most three numbers; the build number tells builds of one day apart.
    console.log(`SHELL_MARKETING_VERSION=${version.split('.').slice(0, 3).join('.')}`);
    console.log(`SHELL_BUILD_NUMBER=${buildNumberOf(version, root)}`);
}
