---
description: How a build gets its version, where the running app reports it, how a version leads to its code, and the store build number for a mobile build.
---

# Versioning

Two kinds of version live in a project made from this template, and they promise different things.

| What | Version | Promise |
| --- | --- | --- |
| The deployed app (what you build from the template) | calendar, `YYYY.MM.DD.N` (`2026.12.14.3`) | which build, and when; nothing depends on it |
| The template itself, and each recipe | semantic, `MAJOR.MINOR.PATCH` | what a project built on it may expect: see [the recipes](../recipes/README.md) |

## Releasing the app

Run the **Release** workflow (`.github/workflows/release.yml`) on `main`. It refuses a commit whose CI was not green, takes
the next version (today's date and one more than the highest counter among today's tags: `harness/release/version.mjs`),
tags the commit with it, builds the image with the version compiled in, pushes it when a registry is set, and publishes a
GitHub release. One release runs at a time. Nobody types a version: a tag later than today fails the run, so versions only go up.

`git show 2026.12.14.3` is the exact code of that build, and the version a running app reports is that tag.

## What the running app reports

`GET /api/version`, the `X-App-Version` header on every response, `app_version` on every log line of a request and of
the jobs it queues, one line at start, and `service.version` on what is sent to the error tracker: see
[the app_version module](../src/modules/support/modules/runtime/modules/app_version/README.md). A build outside the pipeline says `0.0.0-dev`.

## The store build number

A mobile store wants one integer that rises with every build. `node harness/release/version.mjs build-number 2026.12.14.2`
prints `26121402`: the two-digit year, month and day, and the counter as two digits. It rises with every release and fits
a 32-bit integer until 2099. More than 99 releases in one day fails instead of breaking the order. The release workflow
writes it in the release notes, so a mobile build takes it from there.
