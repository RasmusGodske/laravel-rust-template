---
description: "How a change is reviewed, by an agent or a person, through lenses: each a fixed numbered checklist run by its own small reviewer. The reviewer holds no rules of its own and checks only what no automated check can."
---

# Reviewing a change

A review checks that a change follows **this code base's own rules**, the ones written in
[docs](docs/modules.md), the module READMEs and the lenses below. The reviewer brings no rules of
its own: when a review misses something, the fix is a change to those rules, never a cleverer reviewer.

A review must give **the same answer on the same commit**. So it is a set of **lenses**
([review/README.md](review/README.md)): each is one thing a good reviewer looks at, written as a fixed,
numbered checklist with the triggers that say when it applies. One small reviewer runs per lens whose
triggers match the change, reads only the changed files (and what they point at), and answers every
point `followed`, `not_followed` or `not_applicable`, with the file and line. Nothing else is a finding.

The five lenses: [security](review/lenses/security.md), [deep modules](review/lenses/deep-modules.md),
[acting on behalf](review/lenses/acting-on-behalf.md), [naming](review/lenses/naming.md) and
[tests](review/lenses/tests.md).

## What a review does not look at

Whatever a mechanical check decides: formatting, lint, types, tests, the structural checks and the
generated-code check (`npm run qa`). A reviewer never runs them and never answers from them. **When a
reviewer finds something a check could catch, that becomes a check**, and the lens point goes.

## How it runs

`npm run review:run -- --base origin/main` reviews the current branch:

1. **Plan** (no model): from the base, the head and the lenses' triggers it decides which lenses apply and
   which changed files each covers, and writes each reviewer's brief and diff (every line carries its line number)
   under `.review/`. The same commits give the same plan. `--plan-only` prints it.
2. **Review**: one reviewer per lens, with read access to the repository and nothing else, answers each numbered
   point. The answers are kept by the hash of what was asked, so the same commit gives the same findings on a second run.
3. **Fan in** (no model): the answers are merged into one report and one verdict. A point is a finding when it
   is `not_followed`; a lens that did not answer a point counts as not followed.

CI runs the same command when a pull request is opened ready or marked ready (`.github/workflows/review.yml`), on the
`pull_request` event only, for pull requests from a branch of this repository that the owner or the workspace agents' GitHub App
opened (the author's numeric user id is checked, so no one else's pull request reads the secret). It runs through Claude Code
(`claude -p`) and needs the repository secret `CLAUDE_CODE_OAUTH_TOKEN`, a subscription token from `claude setup-token`;
without it the job fails and says so. The token reaches the review step only, the comment is scrubbed of anything token-shaped
before a step with no secret posts it, and the reviewer has Read, Grep and Glob inside the checkout and no shell command or network.

## Changing how reviews work

Add a lens by adding a file under `review/lenses/` with its `triggers` and numbered points: the check
`review-lenses` fails on a lens without triggers or without numbered points. The reviewer command is set by
`REVIEW_COMMAND` (default `claude`), which is how the tests run the whole pipeline without a model.
