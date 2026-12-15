---
description: What only a person can do to ship the mobile app to the App Store and Google Play - the accounts, keys and settings, step by step, and which secret each one becomes. The guided form (npm run secrets:guide) walks the same steps and stores each value in Bitwarden.
---

# Human steps for the mobile app

Everything the recipe can do for you, it has done. What is left needs a person, because it is an account, a legal agreement, a payment
or a key that must come from you. Work through the steps in order; each ends with **what you keep** and the secret that value becomes.
`npm run secrets:guide` walks the same steps: it tells you which one is next, asks for each value as you get it, and stores it in
Bitwarden Secrets Manager with its name and notes. Nobody (and no agent) ever reads a value back from Bitwarden.

**Names.** Every secret is named `<slug>-<environment>-<what>`: the slug is `mobile/app.json`'s, the environment is `production`
(or `staging`, see the end), and `<what>` is the suffix written in each step below. The notes of each secret say where it came from, where
it is used and how to rotate it. Example: `my-app-production-android-keystore-base64`.

**What it costs.** Apple Developer Program: about 99 USD a year. Google Play developer account: a one-time 25 USD fee. Bitwarden Secrets
Manager: a plan that includes it (check the current price). The accounts of an organisation need its legal name and a D-U-N-S number, and
Apple and Google verify them, which can take days: start with steps 3 and 4 first.

**Check what you are told here against the stores' own pages.** Both stores move their buttons around; where a name below has changed,
the idea is the same.

## 1. Bitwarden Secrets Manager

You need: a Bitwarden organisation with Secrets Manager switched on (Admin Console, Billing, Subscription, Secrets Manager).

1. Open the Secrets Manager (the app switcher, top left, in the Bitwarden web vault). **Projects, New project**: name it after the app
   (`my-app`). One project holds both the production and the staging secrets of the app.
2. **Machine accounts, New machine account**: `my-app-ci-reader`. Open it, **Projects**, add the project with **Can read**. Nothing more.
   This is the account CI uses. It cannot change anything.
3. Another machine account: `my-app-break-glass`, with the project at **Can read, write**. This one is for you, when something must be
   stored or changed.
4. For each machine account, **Access tokens, Create access token**, and copy the token at once (Bitwarden shows it once).
   - **The reader's token** goes into GitHub as the one secret the repository holds (step 8). Then delete your copy.
   - **The break-glass token** is never stored anywhere. You paste it when the guided form asks for it, and when you are done you close the
     terminal. If you lose it, create another and delete the old one.
5. Note the **project's id** (the project's page address ends with it). It is not a secret; the form asks for it.

What you keep: the project id, and the break-glass token for as long as the form is open. Stored secrets: none yet.

## 2. Android: the upload keystore

You need: `keytool`, which comes with a JDK (the dev container has one once the recipe's tools are installed).

```sh
keytool -genkeypair -v -storetype PKCS12 -keystore upload.keystore -alias upload \
  -keyalg RSA -keysize 2048 -validity 10000
```

It asks for a store password, your name and organisation, and a key password. This is only the **upload** key: Google Play holds the key
that signs what users install (Play App Signing, which you accept when you create the app), so a lost upload key can be replaced.

What you keep, and what it becomes:

| You have | Secret `<what>` |
| --- | --- |
| the `upload.keystore` file | `android-keystore-base64` (the form reads the file and stores it base64-encoded) |
| the store password | `android-keystore-password` |
| the alias (`upload` above) | `android-key-alias` |
| the key password | `android-key-password` |

Afterwards delete the local `upload.keystore`: Bitwarden holds the copy that matters.

## 3. Google Play: the account, the app and API access

1. **Account.** [Play Console](https://play.google.com/console), create a developer account (personal or organisation), pay the fee and
   complete identity verification. An organisation needs a D-U-N-S number. Brand-new personal accounts may have to run a closed test
   with a number of testers for a number of days before they can publish publicly; internal testing, which this recipe uses, is not affected.
2. **The app.** Create app: name, default language, App, Free or paid. Accept Play App Signing. The **package name** is the one in
   `mobile/app.json` (`androidApplicationId`); it can never be changed after the first upload, so decide it first.
3. **The first upload is by hand, once.** Google Play takes no upload through its API for an app that has never had a build. Build or
   download the bundle (CI keeps it as the artifact `android-bundle` even when the upload fails), then Play Console, the app,
   **Test and release, Testing, Internal testing, Create new release**, upload the `.aab`, Save, Next, Start rollout. Add testers under
   the **Testers** tab (an email list). Every build after this one uploads by itself.
4. **API access for CI.**
   1. [Google Cloud console](https://console.cloud.google.com): create a project (or use one), and enable the **Google Play Android
      Developer API** for it.
   2. IAM and admin, **Service accounts, Create service account**: `my-app-play-upload`, no roles. Open it, **Keys, Add key, Create new
      key, JSON**: the file downloads once.
   3. Play Console, **Users and permissions, Invite new users**: paste the service account's email address, and under **App permissions** add
      the app with the permission **Release apps to testing tracks** (and view app information). Accept; it can take a few minutes to apply.
5. **For app links** (a link that opens the app): Play Console, the app, **Test and release, App integrity, App signing**: copy the
   **SHA-256 certificate fingerprint** of the app signing key. The server's `/.well-known/assetlinks.json` needs it (see the recipe's steps).
   It is public, not a secret.

What you keep, and what it becomes:

| You have | Secret `<what>` |
| --- | --- |
| the service account's JSON key file | `google-play-service-account-json` (stored as the file's text) |

## 4. Apple: the developer account

1. Enrol at [developer.apple.com/programs/enroll](https://developer.apple.com/programs/enroll): as an individual, or as an organisation
   (legal entity name, D-U-N-S number, a person with authority). Pay the yearly fee. An organisation's enrolment can take days.
2. Your **Team ID**: developer.apple.com, Account, **Membership details**: 10 characters (letters and digits). It is not a secret, but the
   build needs it, so it is stored with the rest. The server's `apple-app-site-association` file uses it too.

What you keep, and what it becomes:

| You have | Secret `<what>` |
| --- | --- |
| the Team ID | `apple-team-id` |

## 5. App Store Connect: an API key

CI signs in to Apple with an API key, not with your account.

1. [App Store Connect](https://appstoreconnect.apple.com), **Users and Access, Integrations, App Store Connect API, Team Keys**. If it asks you
   to request access first, do. **Generate API key** (the plus): name `my-app-ci`, access **Admin** (App Manager is enough on some teams
   for profiles and uploads; if the profile download is refused, use Admin).
2. **Download the `AuthKey_XXXXXXXXXX.p8` file now: Apple lets you download it once.** Note the **Key ID** in the list and the **Issuer ID**
   above it.

What you keep, and what it becomes:

| You have | Secret `<what>` |
| --- | --- |
| the Key ID | `app-store-connect-key-id` |
| the Issuer ID | `app-store-connect-issuer-id` |
| the `.p8` file | `app-store-connect-key-p8` (stored as the file's text) |

## 6. Apple: the App ID, the certificate and the app record

1. **The App ID.** developer.apple.com, Certificates, Identifiers & Profiles, **Identifiers, +, App IDs, App**. Explicit bundle id: the
   one in `mobile/app.json` (`iosBundleId`). Switch on the capabilities **Push Notifications** and **Associated Domains**. Register.
2. **The distribution certificate.** Certificates, **+, Apple Distribution**. Apple wants a certificate signing request (CSR). On a Mac:
   Keychain Access, Certificate Assistant, Request a Certificate from a Certificate Authority, saved to disk. Without a Mac:
   ```sh
   openssl genrsa -out distribution.key 2048
   openssl req -new -key distribution.key -out distribution.csr -subj "/emailAddress=you@example.com/CN=Your Name/C=DK"
   ```
   Upload the CSR, download `distribution.cer`, then make the `.p12` (it holds the certificate and its private key, with a password you choose):
   ```sh
   openssl x509 -inform DER -in distribution.cer -out distribution.pem
   openssl pkcs12 -export -legacy -inkey distribution.key -in distribution.pem -out distribution.p12
   ```
   (`-legacy` because macOS's `security import` does not read the newer encryption OpenSSL 3 uses by default; on a Mac you can export the
   `.p12` from Keychain Access instead.) Certificates expire after a year; the notes of the secret say how to renew.
3. **The provisioning profile.** Profiles, **+, App Store Connect** (under Distribution), pick the App ID and the certificate, name it
   (`my-app App Store`), generate. You do not download it: CI fetches the profile that holds the certificate on every run. Create a new
   one whenever the certificate is renewed.
4. **The app record.** App Store Connect, **Apps, +, New App**: iOS, a name, the language, the bundle id from step 1, a SKU (any unique text).
   Then **TestFlight**, add your testers (people in the team are internal testers, no review needed). The first build uploaded by CI
   appears there after Apple has processed it.

What you keep, and what it becomes:

| You have | Secret `<what>` |
| --- | --- |
| `distribution.p12` | `apple-certificate-p12-base64` (the form stores it base64-encoded) |
| the `.p12` password | `apple-certificate-password` |

## 7. Firebase: the project, the apps and the push keys

Push notifications go through Firebase Cloud Messaging on both phones.

1. [Firebase console](https://console.firebase.google.com), **Add project**. In it **Add app, Android**: the package name from
   `mobile/app.json`; download `google-services.json`. **Add app, iOS**: the bundle id; download `GoogleService-Info.plist`.
2. **The Apple key for push.** developer.apple.com, Certificates, Identifiers & Profiles, **Keys, +**: tick **Apple Push Notifications
   service (APNs)**, continue, register, and download the `.p8` (once). Firebase console, Project settings, **Cloud Messaging**, the iOS app,
   **APNs authentication key, Upload**: the `.p8`, its Key ID and your Team ID. Firebase keeps it; you do not need it again, so it is not stored.
3. **The server's sender.** Firebase console, Project settings, **Service accounts, Generate new private key**: a JSON file. The server
   reads it from its own configuration; the form keeps a copy in Bitwarden so a person can find it.

What you keep, and what it becomes (the first two are optional: without them the app builds, without push):

| You have | Secret `<what>` |
| --- | --- |
| `google-services.json` | `firebase-android-google-services-json` |
| `GoogleService-Info.plist` | `firebase-ios-google-service-info-plist` |
| the service account's JSON | `fcm-service-account-json` |

## 8. GitHub: the one secret

Repository, **Settings, Secrets and variables, Actions, New repository secret**: name `BITWARDEN_MOBILE_READER_TOKEN`, value the reader's
access token from step 1. This is the only secret GitHub holds for the mobile app. Everything else CI reads from Bitwarden by name.

Then try it: **Actions, mobile:android, Run workflow**. With the secrets in place it signs and uploads to Google Play's internal testing
track; without them it ends green with a notice that lists exactly which names are missing. `npm run secrets:guide -- --check` lists them
too. iOS: **Actions, mobile:ios, Run workflow** (a macOS runner: each minute counts ten against a private repository's allowance, so run it
deliberately; it never runs on a pull request, and it does not start at all while credentials are missing).

## After the first builds

A person presses release: Google Play Console, internal testing, **Promote release** to closed or production; App Store Connect, the app,
the version, pick the TestFlight build, and **Submit for Review**. The workflows stop at the testing tracks on purpose. (Apple's review
rules are not part of this recipe.)

## The staging app (optional)

The same shell, pointed at the staging site, as a second app next to the real one (its own name, bundle id and package id, for example
"My App Staging"), sent only to TestFlight and Google Play's internal testing track. Its main use: testing a change to the shell on real
phones before it reaches everyone (web changes reach the app live anyway). To have it:

1. Add `mobile/app.staging.json` with the fields that differ (name, ids, scheme, `serverUrl`).
2. Do steps 2 to 7 again for the staging ids: a Play app and an App Store Connect app, an App ID and profile, and Firebase apps (the same
   Firebase project is fine). The upload keystore, the service account, the certificate and the API key can be the same files.
3. `npm run secrets:guide -- --variant staging`: it stores every value again under the `staging` names
   (`my-app-staging-android-keystore-base64`, ...), because a name always carries its environment.
4. Build it: Actions, mobile:android or mobile:ios, Run workflow, **variant: staging**.
