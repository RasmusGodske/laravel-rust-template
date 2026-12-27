---
description: "What a way to sign in registers, once: the one type every sign-in method submits and every consumer (the sign-in pages, the settings overview, registration, erasing a user) asks. It names no method and reads no setting."
level: platform
depends_on:
  - crate: inventory
    reason: "Methods submit their registration at compile time; the registry collects them."
---

# Sign-in registry

A sign-in method is added, or removed, in one place: its own module. That module submits one `SignInMethodRegistration` and everything that has to
know about methods asks the registrations, in order, and names none of them:

- **the settings overview** lists them (`setting`), and asks how each is switched on (`switch`): `Ticked` in `sign_in.methods`, or by a rule of its own
  (its module decides: a provider is configured, say);
- **the sign-in page** asks each for its buttons and for where to send the person at once (`buttons`, `go_straight`);
- **creating a user** (the first admin, sign-up, an invitation, `admin:create`) tells each what a new account gets (`set_up_new_account`), and asks
  whether an account made by signing up can sign in with it (`signs_up`);
- **the default of `sign_in.methods`** asks which are on when nobody said (`on_from_the_start`);
- **erasing a user** has each forget what it holds (`forget`);
- **linking by email** asks whether the account has a credential of its own that a provider did not vouch for (`has_own_credential`).

A field a method has no use for is left out (`SignInMethodRegistration::new(..)` then `with_*`), so adding a question later changes no method that has no
answer to it. The registry is the lowest module of the family: the settings overview reads it and so do the methods and the family's pages, so it
reads none of them.

The factors a method shares with the second step are not the method's to erase: they live in `factor`, which erasing a user
calls on its own.
