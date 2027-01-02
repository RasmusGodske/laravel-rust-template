---
description: The index of every check that fails the build, one page each.
---

# Checks

`qa` runs every check, and CI runs `qa`. A failing check names its rule, says how to fix it and
links its page here. Every check has a fixture in its test that breaks the rule.

- [module-shape](../harness/docs/checks/module-shape.md)
- [module-dependencies](../harness/docs/checks/module-dependencies.md)
- [frontend-mirror](../harness/docs/checks/frontend-mirror.md)
- [docs](../harness/docs/checks/docs.md)
- [generated-in-module](../harness/docs/checks/generated-in-module.md)
- [model-in-view](../harness/docs/checks/model-in-view.md)
- [component-boundaries](../harness/docs/checks/component-boundaries.md)
- [design-tokens](../harness/docs/checks/design-tokens.md)
- [suppressions](../harness/docs/checks/suppressions.md)
- [forbidden-words](../harness/docs/checks/forbidden-words.md)
- [no-handwritten-backend-types](../harness/docs/checks/no-handwritten-backend-types.md)
- [tests-mirror-modules](../harness/docs/checks/tests-mirror-modules.md)
- [tests-build-data-through-services](../harness/docs/checks/tests-build-data-through-services.md)
- [recipes](../harness/docs/checks/recipes.md)
- [version-from-pipeline](../harness/docs/checks/version-from-pipeline.md)
- [dependency-records](../harness/docs/checks/dependency-records.md)
- [dependency-exceptions](../harness/docs/checks/dependency-exceptions.md)
- [pinned-dependencies](../harness/docs/checks/pinned-dependencies.md)
- [workflow-actions](../harness/docs/checks/workflow-actions.md)
- [repository-settings](../harness/docs/checks/repository-settings.md)
- [secrets-list](../harness/docs/checks/secrets-list.md)
- [secret-scanner](../harness/docs/checks/secret-scanner.md)
- [known-errors](../harness/docs/checks/known-errors.md)
- [restore-drills](../harness/docs/checks/restore-drills.md)
- [scheduled-jobs](../harness/docs/checks/scheduled-jobs.md)
- [personal-data-register](../harness/docs/checks/personal-data-register.md)
- [protected-data](../harness/docs/checks/protected-data.md)
- [translations](../harness/docs/checks/translations.md)
- [ux-decisions](../harness/docs/checks/ux-decisions.md)
- [handlers-delegate](../harness/docs/checks/handlers-delegate.md)
- [one-writer](../harness/docs/checks/one-writer.md)
- [ambient-actor](../harness/docs/checks/ambient-actor.md)
- [authorization-only](../harness/docs/checks/authorization-only.md)
- [no-account-delete](../harness/docs/checks/no-account-delete.md)
- [no-personal-data-in-logs](../harness/docs/checks/no-personal-data-in-logs.md)
- [no-sql-from-strings](../harness/docs/checks/no-sql-from-strings.md)
- [migrations](../harness/docs/checks/migrations.md)
- [query-services-read-only](../harness/docs/checks/query-services-read-only.md)
- [routes-tree](../harness/docs/checks/routes-tree.md)
- [middleware-in-routes](../harness/docs/checks/middleware-in-routes.md)
- [jobs-have-contexts](../harness/docs/checks/jobs-have-contexts.md)
- [event-keys](../harness/docs/checks/event-keys.md)
- [seed-through-services](../harness/docs/checks/seed-through-services.md)
- [navigation-file](../harness/docs/checks/navigation-file.md)
- [log-events](../harness/docs/checks/log-events.md)
- [page-purpose](../harness/docs/checks/page-purpose.md)
- [deterministic-tests](../harness/docs/checks/deterministic-tests.md)
- [mcp-tools-mounted](../harness/docs/checks/mcp-tools-mounted.md)
- [review-lenses](../harness/docs/checks/review-lenses.md)

## How the checks read Rust

Checks that look at Rust code read it through a parser, not through text patterns: [`harness/syn-scan`](../harness/syn-scan/README.md) (a small Rust
program using `syn`) turns each file into facts (functions, calls with what they were called on, paths, `use`s, types with
their derives and fields, impls, attributes, visibilities, string literals), and `harness/lib/rust-facts.mjs` hands them to
the checks. A word in a comment or a string is never code, a call split over lines is one call, and a file that does not parse
is a finding of its own. The scanner builds itself the first time a check runs. Rules that need type information (what a value
*is*, not what it is called) would use Dylint; none of today's rules do.

## A pipeline that runs on pull requests only

Some checks assume a pipeline that runs on every push to the default branch and on a schedule (the secret scan wants a `push:` trigger, `scheduled-jobs` wants each
scheduled workflow to have its schedule). A private repository with few free minutes trims its workflows to pull requests only, and those checks then failed on a
repository that had changed nothing else. Say so once, in `.github/repository-settings.json`: `"pipeline": "pull_request_only"` (the default is `"full"`). The checks that
assumed a push run or a schedule stop asking for one; everything else still holds. A release needs a full run of CI on its commit: with no push run there is none, so a person
starts CI by hand on the default branch (Actions, CI, Run workflow; CI has `workflow_dispatch`), and the release accepts that run (`harness/release/ci-green.mjs`).

## The release build leaves out the helpers

`support/testing`, `support/development`, a domain's `testing` module and the dev seed (`database/seeders`) sit behind the cargo feature `dev-tools` (on by
default, so tests and `npm run types:generate` have them). The image builds with `--no-default-features` (only the image the browser tests run against is built with them, because those tests need the seed), and
`harness/ci/release-without-dev-tools.sh` (a CI step) builds the same release and reads its symbols with
`harness/ci/no-dev-tools-in-binary.mjs`, which fails if any of that code is in it (the image's own binary is stripped).
