---
description: Sending a push notification to a person's phones. One small interface with a real sender (Firebase Cloud Messaging, HTTP v1), a fake that keeps what it "sent", and a disabled state that says so; where the tokens come from is the device key module's.
level: platform
depends_on:
  - module: identity/actor
    reason: Every action receives an Actor.
  - module: identity/user
    reason: Admins may send to anyone, through the user module's authorization service.
  - module: identity/authentication/sign_in_method/device_key
    reason: The phones that registered a push token, and the platform of each.
  - module: support/runtime/action_check
    reason: Every may and can question answers with an action check.
  - crate: ring
    reason: Signs the assertion that trades the service account for a Firebase access token (RS256).
  - crate: base64
    reason: The assertion and the service account's key are base64 text.
---

# Push notification

`PushSendOnBehalfService::send_to_user(user_id, message)` sends one message to every live phone of a user that registered a token, and
answers with a report: how many were sent, how many failed (and why, in the log), and whether sending is **disabled**. A person may send to
themselves, an admin to anyone.

The driver is `PUSH_DRIVER`:

- `fcm` sends through Firebase Cloud Messaging (HTTP v1). It needs `FCM_PROJECT_ID` and the Firebase service account, either as JSON in
  `FCM_SERVICE_ACCOUNT_JSON` or as a file in `FCM_SERVICE_ACCOUNT_FILE`. The service account needs the role *Firebase Cloud Messaging API
  Admin*; the same Firebase project holds the Android and the iOS app, and the iOS app needs the APNs key uploaded there.
- `fake` keeps every message in memory (`PushSendService::fake_sent_to(token)` reads them); the default outside production.
- `disabled`, or anything else, which includes the default in production: **disabled**. Nothing is sent, the report says `disabled`, and a warning in the log
  names what to set. A message is never dropped without a trace.

A token Firebase no longer knows (`UNREGISTERED`) is reported in `stale_device_ids`, so the caller may clear it; sending does not edit phones.
