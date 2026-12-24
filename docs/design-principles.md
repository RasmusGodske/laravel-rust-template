---
description: How the template follows the design principles package, rule by rule, and how to read and keep the coverage files.
---

# Design principles

The template follows the principles of [`@rasmusgodske/design-principles`](https://github.com/RasmusGodske/design-principles),
a dev dependency pinned to one version. The installed package is the version that counts:
`npx design-principles list` shows every principle and its rule keys, and
`npx design-principles show <key>` shows one rule and how it is checked.

## Coverage

`design-principle-coverage/<principle>/<rule-key>.md` says, for every rule of the installed version,
how the template stands:

| Status | Meaning | Names |
| --- | --- | --- |
| `checked` | A check in `harness/checks` fails the build on a breach. | `check:` |
| `review` | No mechanical check; a review lens asks it. | `lens:` |
| `not-yet` | Nothing covers it, and the body says why. | |
| `not-applicable` | The rule does not fit the template, and the body says why. | |

`design-principle-coverage/sources.json` lists the checks and lenses a file may name, with their paths.
`npm run qa` runs `npx design-principles coverage --strict`, which fails on a missing file, a rule that no longer
exists, a status without its reason and a name that is not in `sources.json`. Upgrading the package
shows what moved: `npx design-principles whatsnew`, and the coverage check lists files looked at against an older version.

When a check or lens is added, point the rules it covers at it and move them from `not-yet`.
A rule is `checked` only when a failing fixture proves the check catches a breach.

## Families

The principles come in families (`code`, `ux`, `shared`, `operations`). `design-principle-coverage/sources.json` names the ones
adopted here: **`code`, `ux` and `shared`**. `operations` is not: the package describes it as the principles for *how an application is run*
(where it is hosted, how its data is kept and recovered, who may reach what, how one thing is kept apart from another) and asks it of a
project by name only. What is in this repository is the application and the template it is lifted from; where an instance of it is hosted, backed up and
watched is the business of the repository that deploys it, so its two principles (`any-moment-can-be-restored`, `operators-can-look`) are asked of that
repository and not of this one. Adopting `operations` later is a line in `sources.json` and `coverage init`; no key changes.

## UX passes

Each pull request that holds pages against the ux principles keeps its before and after pictures beside it: [the UX passes](ux/README.md).

## One decision

[`every-action-through-a-service.four-base-services`](../design-principle-coverage/every-action-through-a-service/every-action-through-a-service.four-base-services.md)
is deliberately not followed: a base service is added when its first caller needs it.

## The package and the age gate

`.npmrc` keeps npm's 14-day release-age gate on for everything and exempts only the `@rasmusgodske`
scope, the owner's own package, which is published through trusted publishing and so is often younger than the gate.
