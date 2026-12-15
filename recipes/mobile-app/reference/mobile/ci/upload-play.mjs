// Puts an App Bundle on a track of Google Play through the Google Play Developer API (androidpublisher v3), with a service account.
//
//   GOOGLE_PLAY_SERVICE_ACCOUNT_JSON_FILE=<file> node mobile/ci/upload-play.mjs <bundle.aab> <package> [track=internal]
//
// One edit: insert the bundle, assign it to the track as a completed release, commit. It uses only Node's own fetch and crypto,
// so no third-party action touches the signing account. Exit codes: 0 uploaded, 1 refused or failed, 3 the app has never had a
// first upload (Google Play accepts none through the API: upload the first bundle by hand once, human-steps.md step 3).
import { createSign } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications';
const UPLOAD = 'https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications';

const base64url = (input) => Buffer.from(input).toString('base64url');

/** A signed JWT-bearer assertion for the service account; exchanged for an access token. */
export function assertion(account, now = Math.floor(Date.now() / 1000)) {
    const head = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claims = base64url(
        JSON.stringify({
            iss: account.client_email,
            scope: 'https://www.googleapis.com/auth/androidpublisher',
            aud: 'https://oauth2.googleapis.com/token',
            iat: now,
            exp: now + 3000,
        }),
    );
    const signature = createSign('RSA-SHA256').update(`${head}.${claims}`).sign(account.private_key, 'base64url');
    return `${head}.${claims}.${signature}`;
}

async function call(url, token, init = {}) {
    const response = await fetch(url, {
        ...init,
        headers: { authorization: `Bearer ${token}`, ...(init.headers ?? {}) },
    });
    const text = await response.text();
    if (!response.ok) {
        const error = new Error(
            `${init.method ?? 'GET'} ${url.replace(/\?.*/, '')} answered ${response.status}: ${text.slice(0, 400)}`,
        );
        error.status = response.status;
        throw error;
    }
    return text ? JSON.parse(text) : {};
}

export async function upload({ bundlePath, packageName, track = 'internal', account }) {
    const form = new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: assertion(account),
    });
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: form });
    if (!tokenResponse.ok)
        throw new Error(`Google refused the service account: ${(await tokenResponse.text()).slice(0, 200)}`);
    const { access_token: token } = await tokenResponse.json();

    const edit = await call(`${API}/${packageName}/edits`, token, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
    });
    const bundle = await call(`${UPLOAD}/${packageName}/edits/${edit.id}/bundles?uploadType=media`, token, {
        method: 'POST',
        headers: { 'content-type': 'application/octet-stream' },
        body: readFileSync(bundlePath),
    });
    await call(`${API}/${packageName}/edits/${edit.id}/tracks/${track}`, token, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
            track,
            releases: [{ versionCodes: [String(bundle.versionCode)], status: 'completed' }],
        }),
    });
    await call(`${API}/${packageName}/edits/${edit.id}:commit`, token, { method: 'POST' });
    return bundle.versionCode;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const [bundlePath, packageName, track = 'internal'] = process.argv.slice(2);
    const file = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON_FILE;
    if (!bundlePath || !packageName || !file) {
        console.error(
            'usage: GOOGLE_PLAY_SERVICE_ACCOUNT_JSON_FILE=<file> node upload-play.mjs <bundle.aab> <package> [track]',
        );
        process.exit(2);
    }
    try {
        const versionCode = await upload({
            bundlePath,
            packageName,
            track,
            account: JSON.parse(readFileSync(file, 'utf8')),
        });
        console.log(`Uploaded ${packageName} version code ${versionCode} to the ${track} track.`);
    } catch (error) {
        if (error.status === 404 || /applicationNotFound|no apk|has not been published/i.test(error.message)) {
            console.error(
                `Google Play has no first release of ${packageName} yet, and takes none through its API. Upload the bundle (the workflow kept it as an artifact) by hand once: ` +
                    'Play Console, the app, Test and release, Testing, Internal testing, Create new release. Every build after that uploads by itself.',
            );
            process.exit(3);
        }
        console.error(`Google Play refused the upload: ${error.message}`);
        process.exit(1);
    }
}
