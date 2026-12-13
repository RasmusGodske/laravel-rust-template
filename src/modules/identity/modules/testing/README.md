---
description: "Test helpers that know who someone is: a user who can sign in by password, and signing in. Used by tests only."
level: tooling
depends_on:
  - module: identity/actor
    reason: The helpers build and hand out Actors.
  - module: identity/authentication/sign_in_method
    reason: Creating a test user goes through the registration service, as the app does.
  - module: identity/authentication/sign_in_method/password
    reason: A test user gets a password the way a real one does.
---

# Identity testing

`sign_in`, `user_with_password` and the `PASSWORD` every test user gets. They go through the modules' public services,
never the database, so a test exercises the rules the app does. The application builder and the mail helper are
generic and live in [support/testing](../../../support/modules/testing/README.md).
