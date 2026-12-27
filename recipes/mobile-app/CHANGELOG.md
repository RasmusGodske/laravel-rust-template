---
description: What changed in the mobile app recipe in each version, and how to update a project that has it.
---

# Changelog: mobile app

## 1.0.2 (template 0.25.0)

The device key registers once as every sign-in method now does (`SignInMethodRegistration`), and names its kind with `AuthenticationSignInMethodKind::named("device_key")`
instead of a variant of an enum. The steps say which hunks of `modified-files.patch` (the kind file and the deletion service) to leave out.

**Updating a project:** take `device_key_sign_in_creation_on_behalf_service.rs`, add the registration to the method (see the steps), and remove the `DeviceKey` variant and the
`DeviceKeyDeletionService` line from the files that had them. Not proven: the registration is described in the steps, not shipped in `reference/`.

## 1.0.1 (template 0.8.0)

The door returns where the person goes next (`SignInNext`), because the template now runs sign-in steps (a second factor) before a session
starts. The device-key method says whether a step is waiting: `DeviceKeyIssued` gets `next` (a page, or nothing), and the shell opens it.

**Updating a project:** take the changed files of `reference/src/.../device_key/` (`device_key_issued.rs`, the two on-behalf services) and
`deviceKey.ts`; `npm run types:generate`. `modified-files.patch` was cut against template 0.7.0: on 0.8.0 some hunks (the sign-in method kinds, `Cargo.toml`, `docs/modules.md`) do not apply and are made by hand, as steps-backend.md already says. Not proven on a phone: the second-factor page in the shell has only had its Rust side tested.

## 1.0.0 (template 0.7.0)

First version. Adds the Capacitor shell with push, biometric sign-in and app links, the offline banner, the Android and iOS workflows that
upload to the testing tracks, and the Bitwarden secrets with their guided form.

**Updating a project:** none; this is the first version.
