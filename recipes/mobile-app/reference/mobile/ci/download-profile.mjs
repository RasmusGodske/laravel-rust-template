// Downloads the App Store provisioning profile of the app's bundle id with the App Store Connect API key, and installs the one
// that holds the distribution certificate imported into the build's keychain.
//
//   node mobile/ci/download-profile.mjs <bundle-id> <out-dir>      reads APP_STORE_CONNECT_KEY_ID, _ISSUER_ID and the key from APP_STORE_CONNECT_KEY_P8_FILE
//
// Prints the profile's UUID on the last line. UNVERIFIED here: it talks to Apple's API and needs a macOS runner (`security`).
import { execFileSync } from 'node:child_process';
import { createSign } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const base64url = (input) => Buffer.from(input).toString('base64url');

/** An App Store Connect API token: ES256, valid for 15 minutes. */
export function token({ keyId, issuerId, privateKey, now = Math.floor(Date.now() / 1000) }) {
    const head = base64url(JSON.stringify({ alg: 'ES256', kid: keyId, typ: 'JWT' }));
    const claims = base64url(JSON.stringify({ iss: issuerId, iat: now, exp: now + 900, aud: 'appstoreconnect-v1' }));
    const signature = createSign('SHA256')
        .update(`${head}.${claims}`)
        .sign({ key: privateKey, dsaEncoding: 'ieee-p1363' }, 'base64url');
    return `${head}.${claims}.${signature}`;
}

async function api(path, jwt) {
    const response = await fetch(`https://api.appstoreconnect.apple.com/v1/${path}`, {
        headers: { authorization: `Bearer ${jwt}` },
    });
    if (!response.ok)
        throw new Error(
            `App Store Connect answered ${response.status} for ${path.split('?')[0]}: ${(await response.text()).slice(0, 300)}`,
        );
    return response.json();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const [bundleId, outDir] = process.argv.slice(2);
    const jwt = token({
        keyId: process.env.APP_STORE_CONNECT_KEY_ID,
        issuerId: process.env.APP_STORE_CONNECT_ISSUER_ID,
        privateKey: readFileSync(process.env.APP_STORE_CONNECT_KEY_P8_FILE, 'utf8'),
    });
    const keychain = process.env.SIGNING_KEYCHAIN;
    // The SHA-1 of every identity in the temporary keychain: a profile is usable only when it holds one of them.
    const identities = execFileSync('security', ['find-identity', '-v', '-p', 'codesigning', keychain], {
        encoding: 'utf8',
    })
        .split('\n')
        .map((line) => line.match(/^\s*\d+\)\s+([0-9A-F]{40})/)?.[1])
        .filter(Boolean);
    if (identities.length === 0)
        throw new Error(
            'The imported certificate holds no valid code signing identity (expired, or without its private key).',
        );

    const bundles = await api(`bundleIds?filter[identifier]=${encodeURIComponent(bundleId)}&filter[platform]=IOS`, jwt);
    const bundle = bundles.data.find((item) => item.attributes.identifier === bundleId);
    if (!bundle) throw new Error(`No App ID ${bundleId} in this Apple team: register it (human-steps.md, step 6).`);
    const profiles = await api(
        `bundleIds/${bundle.id}/profiles?filter[profileType]=IOS_APP_STORE&filter[profileState]=ACTIVE&include=certificates&limit=50`,
        jwt,
    );

    mkdirSync(outDir, { recursive: true });
    for (const profile of profiles.data) {
        const file = join(outDir, `${profile.attributes.uuid}.mobileprovision`);
        writeFileSync(file, Buffer.from(profile.attributes.profileContent, 'base64'));
        const decoded = execFileSync('security', ['cms', '-D', '-i', file], { encoding: 'utf8' });
        const holdsCertificate = identities.some((sha) => {
            const certificates = [...decoded.matchAll(/<data>\s*([A-Za-z0-9+/=\s]+?)\s*<\/data>/g)].map((match) =>
                match[1].replace(/\s+/g, ''),
            );
            return certificates.some(
                (certificate) =>
                    execFileSync('shasum', ['-a', '1'], { input: Buffer.from(certificate, 'base64'), encoding: 'utf8' })
                        .slice(0, 40)
                        .toUpperCase() === sha,
            );
        });
        if (holdsCertificate) {
            const installed = join(process.env.HOME, 'Library/MobileDevice/Provisioning Profiles');
            mkdirSync(installed, { recursive: true });
            writeFileSync(join(installed, `${profile.attributes.uuid}.mobileprovision`), readFileSync(file));
            console.log(`Profile "${profile.attributes.name}" holds the imported certificate.`);
            console.log(profile.attributes.uuid);
            process.exit(0);
        }
        console.log(`Profile "${profile.attributes.name}" does not hold the imported certificate; skipped.`);
    }
    throw new Error(
        `None of the active App Store profiles of ${bundleId} holds the imported distribution certificate: create one at developer.apple.com, Profiles (human-steps.md, step 6).`,
    );
}
