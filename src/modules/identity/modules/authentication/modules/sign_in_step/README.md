---
description: The family of steps that run between a sign-in method proving who someone is and the session starting. The template ships one, the second factor; a project adds its own (accept the terms, choose a language) from any module.
level: platform
depends_on:
  - module: identity/authentication/sign_in_step/second_factor
    reason: The one step the template ships.
---

# Sign-in steps

A sign-in method only reports what it proved ("this is Martin, one factor") and knows nothing of steps. The attempt it starts
lives in [authentication](../../README.md), which runs the registered steps in order: each answers "does this person need me?",
and says when it is done. Only when every step that applies is done does the attempt become a session.

## Adding a step

Any module can add one: submit a `SignInStepRegistration` (a key, an order, the question, the page where it is done) with
`inventory::submit!`, serve the page, and call `SignInStepCompletionService::complete` when the person is done. Nothing in
authentication changes.

| Step | What it asks |
| --- | --- |
| [second factor](modules/second_factor/README.md) | A second piece of evidence, when the project requires one and the method did not already bring two |
