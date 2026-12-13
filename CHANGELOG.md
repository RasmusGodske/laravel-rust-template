---
description: What changed in the template in each version, and how to bring a project that has drifted up to it. Written for a person or an agent reading it with the project open.
---

# Changelog

The template follows semantic versioning, because projects build on it: a patch changes nothing a project must do, a minor
adds something a project may take in, a major asks the project to change. Each entry says what changed, why, and **how to
catch up**, written so it can be applied to a project that has moved on from the template. The recipes have their own
versions and changelogs (`recipes/<name>/CHANGELOG.md`); this file only says when one moves. The project's `template-origin.json`
records the version it started from.

## 0.5.0

The first versioned release. Everything below existed before it; a project made from the template at this version needs nothing.
A project that began earlier and wants these in: take what you want from the list, each point says where to look.

- **Design principles adopted** (`@rasmusgodske/design-principles` 7.2.0): `design-principle-coverage/` says how each rule stands,
  `npm run qa` checks it with `--strict`, `docs/design-principles.md` explains. *Catch up:* add the package, run
  `npx design-principles coverage init`, and write each file honestly.
- **Watched dependencies:** everything pinned (images and workflow steps by digest, npm packages exactly), `renovate.json`
  (grouped, 14-day wait except security fixes, patch and minor merge when green, majors wait for a person), `osv-scanner` and
  `cargo-deny` in CI and on a daily schedule (`.github/workflows/scheduled-scan.yml`), exceptions only with a reason and an end date
  (`osv-scanner.toml`), a record per direct dependency (`dependencies.json`), and the checks `pinned-dependencies`, `dependency-records`
  and `dependency-exceptions`. *Catch up:* copy those files, then write a record for each of your own dependencies.
- **Versioning:** a release workflow tags `YYYY.MM.DD.N`, the version is compiled into the binary (`build.rs`, `APP_VERSION`), there is a
  version endpoint, the version is on every response and log line, and `harness/release/version.mjs` derives the store build number.
  See `docs/versioning.md`. *Catch up:* add the `support/runtime/app_version` module, `build.rs`, the Dockerfile arguments, the route in
  `src/routes/api/version.rs`, the middleware in `src/routes/mod.rs` and the release workflow.
- **Recipes:** optional extras live in `recipes/`, and the skill `template-recipes` lists them, applies one or more, and catches a project up
  to a newer template version. First recipe: `activity-export` 1.0.0. *Catch up:* copy `recipes/`, `.agents/skills/template-recipes/`, `justfile`
  and `template-origin.json` (set `template.version` to the version you are on).
- The dev seed with believable data and `npm run screenshots` for every page; a check that tests build other modules' data through services.
