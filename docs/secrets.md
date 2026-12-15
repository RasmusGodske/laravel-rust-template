---
description: Where the list of every secret and setup value lives, how names are written, what a scanner and two checks keep true, and what to do when a secret leaks.
---

# Secrets and setup values

[`secrets.json`](../secrets.json) is the list: one keyed entry for each secret or setup value that a workflow, `.env.example` or the configuration asks for, never a value. An entry says what it is for, where it lives, what uses it, whether it is secret, and how to rotate it. Add the entry in the same change that adds the thing.

- **Two checks keep it true.** `secrets-list` fails on a name something asks for that is not listed, and on a listed name nothing asks for (a value that lives only at a provider is marked `external`, with why). `secret-scanner` fails when CI stops scanning every pull request and push with gitleaks, or when an allowlist entry in `.gitleaks.toml` has no reason. See [checks](checks.md).
- **Naming.** In a secret store: broad to narrow, environment last (`product-service-what-environment`). The keys in the list are the names the tools ask for, which cannot follow the order.
- **One home for a costly secret.** The `APP_KEY` and any signing key: one home with the value and its notes (origin, use, rotation), every other place a copy that can be rebuilt from it. A cheap one (a repository secret minted in a tool's settings) lives where it is used, and its entry says how to mint a new one.
- **When one leaks** it is rotated, not only deleted: replace it at its home, update the copies, then remove the old one from where it was exposed.
- **No value in logs.** `no-personal-data-in-logs` fails on a log field named like a secret (token, password, key, credential).
