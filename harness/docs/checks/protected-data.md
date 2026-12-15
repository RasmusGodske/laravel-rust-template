---
description: "The protected-data check (R34): the key that encrypts stored values is not in the image the app runs from, and the example environment leaves it empty."
---

# protected-data (R34)

**The build fails when:** the Dockerfile sets `APP_KEY` or `APP_PREVIOUS_KEYS`, `.dockerignore` does not list `.env`, or `.env.example` has a value for `APP_KEY`.

## Why

Whoever gets a copy of the image or the database must not get the key with it. The key is read at start from the environment or the secret store; a key baked into the image, copied in with `.env`, or left in the example file would travel with every copy.

## How to fix

remove the key from the Dockerfile (pass it with `docker run -e APP_KEY=...` or the secret store), add `.env` to `.dockerignore`, and leave `APP_KEY=` empty in `.env.example`. See [protected data](../../../docs/protected-data.md).

## Where it lives

`harness/checks/protected-data.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs protected-data`.
