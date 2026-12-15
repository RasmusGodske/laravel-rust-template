---
description: "The secrets-list check (R29): every secret or setup value a workflow, `.env.example` or the configuration asks for is on `secrets.json`, and nothing on it is unused."
---

# secrets-list (R29)

**The build fails when:** a name that a workflow (`secrets.X`, `vars.X`), `.env.example` or an `#[env("X")]` field asks for is not on `secrets.json`, a listed name is asked for by nothing (and is not marked `external`), or an entry lacks what it is for, where it lives, used by, secret or rotate.

## Why

A secret nobody wrote down is lost the day its owner leaves, and a list that only grows stops being read. Every name a pipeline or the configuration asks for is on one list in the repository (what it is for, where it lives, who uses it, whether it is secret, how to rotate it), and nothing on the list is unused. No value is ever on it.

## How to fix

Add an entry (or remove the unused one) in `secrets.json`; a value that lives only at a provider is marked `external` with the reason.

## Where it lives

`harness/checks/secrets-list.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs secrets-list`.
