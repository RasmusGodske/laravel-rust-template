---
description: "What a way to sign in registers, once: the one type every sign-in method submits and every consumer (the sign-in pages, the settings overview, registration, erasing a user) asks. It names no method and reads no setting."
level: platform
depends_on:
  - crate: inventory
    reason: "Methods submit their registration at compile time; the registry collects them."
  - crate: serde
    reason: "A way as the sign-in page receives it is serialized."
  - crate: serde_json
    reason: "A method's part of the page carries its own data, in the method's own shape."
  - crate: ts_rs
    reason: "The way the sign-in page receives is a generated TypeScript type."
---

# Sign-in registry

A sign-in method is added, or removed, in one place: its own module. That module submits one `SignInMethodRegistration` and everything that has to
know about methods asks the registrations, in order, and names none of them:

- **the settings overview** lists them (`setting`), asks how each is switched on (`switch`: ticked in `sign_in.methods`, or by a rule of the method's own),
  whether it is on when nobody said (`on_from_the_start`), and whether it works now and, if not, why in words (`works_now`);
- **the sign-in page** asks each that is on and works for its part of the page (`group`, `page_data`) and for where to send the person at once
  (`go_straight`), and asks each "what next for this address?" (`next_step`, from the address's domain and the configuration only, never from whether an
  account exists);
- **creating a user** (the first admin, sign-up, an invitation, `admin:create`) tells each what a new account gets (`set_up_new_account`), and asks whether an
  account made by signing up can sign in with it (`signs_up`);
- **erasing a user** has each forget what it holds (`forget`);
- **linking by email** asks whether the account has a credential of its own that a provider did not vouch for (`has_own_credential`).

A field a method has no use for is left out (`SignInMethodRegistration::new(..)` then `with_*`), so adding a question later changes no method that has no
answer to it. The registry is the lowest module of the family: the settings overview reads it and so do the methods and the family's pages, so it reads none
of them.

The factors a method shares with the second step are not the method's to erase: they live in `factor`, which erasing a user calls on its own.
