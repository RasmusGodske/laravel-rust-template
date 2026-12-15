---
status: checked
check: secrets-list
version: 1.0.0
---

The `secrets-list` check reads `secrets.X` and `vars.X` in the workflows, the names in `.env.example` and every `#[env("X")]` field, and fails on one that is not listed. It does not see a name a framework reads on its own (the OIDC providers' client ids): the `OIDC_PROVIDERS` entry says so.
