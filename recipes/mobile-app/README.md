---
description: Store apps for iPhone and Android that load the live site in a thin Capacitor shell, with push notifications, biometric sign-in as a faster way in, app links, offline handling, CI that builds and uploads to TestFlight and Google Play's testing track, and every secret kept in Bitwarden Secrets Manager.
version: 1.0.1
needs: {}
conflicts-with: {}
tools:
  node: runs the shell's scripts and tests
  cargo: builds and tests the Rust code
  java: JDK 21, builds the Android app (the dev container needs it; see steps.md for the Dockerfile lines)
  android-sdk: platform 36 and build-tools 36.0.0, builds the Android app
  bws: the Bitwarden Secrets Manager CLI, used by the guided form (a person runs it, never an agent)
human-steps:
  bitwarden: Create a Bitwarden Secrets Manager project for the app and two machine accounts, one read-only for CI and one read-write for break-glass; save the read-only token as the one GitHub secret.
  apple: Create an Apple Developer account, the App ID with push and associated domains, an App Store Connect API key and a distribution certificate.
  google: Create a Google Play developer account, the app, a service account with access to the Play API, and the Android upload keystore.
  firebase: Create a Firebase project with the Android and iOS apps (push), and upload the APNs key to it.
  rebuild: Rebuild the dev container once, so it has the JDK and the Android SDK.
  forms: Run `npm run secrets:guide` and paste each value; the form stores it in Bitwarden with its name and notes.
---

# Mobile app

Your web app, in the App Store and Google Play. A person installs it from the store (installing from a browser only really works in Chrome),
and it is a thin Capacitor shell that **loads the live website**, so every deploy of the web app reaches every phone at once. A store
release is needed only when the native part changes (a new plugin or permission), which is rare.

**When you'd want it:** employees or customers should find the app in the store, with push notifications and a quick way in.
**Skip it** when a website that works well on a phone is enough.

What it adds:

- **The shell** (`mobile/`): a Capacitor project for Android and iOS, whose one setting file `mobile/app.json` names the app, its ids, its
  address and its sign-in scheme. No bundled frontend; an offline page for when the server cannot be reached at all.
- **Offline, kept simple:** once the page is loaded and the phone goes offline, a banner says so and actions that need the server are
  disabled. No cache, no queue of actions to send later.
- **Push notifications:** the phone registers its Firebase token after sign-in; the server sends through Firebase (FCM) to a person's phones;
  a tap opens the page the push names, and only a page on the app's own server.
- **Biometric sign-in as a faster way in, not an extra lock:** after a normal sign-in the app keeps a long-lived device sign-in key in the
  phone's secure storage (Keystore, Keychain) behind Face ID or a fingerprint. When the session has run out, a glance gets a fresh session; the
  key is replaced on every use, a person can see and revoke their phones, and a replayed key revokes its phone. Without biometrics, sign in the normal way.
- **App links:** invite and magic links open the app (universal links on iPhone, app links on Android); the backend serves the two domain
  verification files. Without the app installed a link opens the site.
- **CI** (`.github/workflows/mobile-android.yml`, `mobile-ios.yml`): Android builds on every change to the shell's folder and uploads to Google
  Play's internal testing track; iOS builds on a Mac runner and uploads to TestFlight. They run **only when `mobile/` changes, or by hand**:
  a web change never starts them. Mac minutes count ten times against a private repository's allowance, so iOS has no pull-request trigger,
  and it checks its credentials on a cheap Linux runner before it starts a Mac. A person only presses release in the stores.
- **Secrets in Bitwarden Secrets Manager, not GitHub:** one project per app, a read-only CI machine account whose token is the only secret in GitHub,
  and a break-glass read-write account whose token is never stored. A guided form (`npm run secrets:guide`) walks each setup step and stores each
  value with a name that carries the app and the environment (`<app>-<environment>-<what>`) and notes that say where the value came from, where it
  is used and how to rotate it.
- **An optional staging app:** the same shell under its own name, ids and icon, pointed at the staging site, sent only to the testing tracks,
  installable next to the real app. Mostly for trying a change to the shell on real phones before it reaches everyone. Never required.

What it needs from you: accounts and keys only a person can make. [human-steps.md](human-steps.md) walks through every one, and `npm run secrets:guide`
stores each value. Without them the project still builds Android debug builds; the signed builds and uploads stop at "credentials missing".

Not included, on purpose: camera or photo features (Apple wants each permission used by a real feature), an Apple review checklist, a cache or an
action queue for offline.

How to apply it: [steps.md](steps.md). What changed between versions: [CHANGELOG.md](CHANGELOG.md).
