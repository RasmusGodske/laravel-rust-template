---
description: The service's own name is set in the deployment, and the app says so at start when it is not - without APP_NAME the pages, the emails and the names of passkeys and authenticator entries call the service "Laravel".
level: foundation
depends_on: []
---

# App name

`APP_NAME` is the name pages, emails, a passkey's relying party and an authenticator entry's issuer carry. Left unset the framework's own name, "Laravel",
stands in. In production the app warns once at start (`app_name.not_set`) so that it is not found by a person reading an email. `AppNameProviderService::should_warn`
is the rule: the name is the framework's default (or empty) and the app runs in production.

## Public surface

`AppNameProviderService` (a start-up provider, added in `app.rs`).
