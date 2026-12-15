---
status: checked
check: key-rotation-test
version: 1.0.0
---

`ProtectedKeyProviderService` fails the boot without a usable `APP_KEY`; the test builds an app with an empty key and sees it refuse.
