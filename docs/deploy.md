---
description: How the app is built into one image, how it starts, and how a project keeps its harness up to date.
---

# Deploy, and keeping a project up to date

## The image

`Dockerfile` has three stages (the Vue build, the Rust release build, a small runtime) and makes one image
that runs as a non-root user. `/health` answers when the app and its database are up. The entrypoint runs
`migrate --force` before the server takes traffic, so a new version never serves with old tables.

CI builds the image on every pull request, starts it against a fresh Postgres and asks `/health`
(`npm run test:image` does the same on your machine). On every merge to main, `.github/workflows/image.yml`
builds and pushes it to the registry set by the CI variable `IMAGE_REGISTRY`. Where it runs is up to each
project.

Set in production: `APP_KEY` (made with `key:generate --show`), `APP_URL` (https, so cookies are `Secure` and
HSTS is sent), `DATABASE_URL`, and an error tracker if you use one (see [observability](observability.md)).

Also decide who must prove a second factor: `AUTH_SECOND_FACTOR` is `off` by default so a new project starts simple; set it to `admins`
or `everyone` before real people use the app. `AUTH_SESSION_DAYS` (30) and `AUTH_STEP_UP_MINUTES` (10) are the other sign-in rules; they
are explained in the [authentication module](../src/modules/identity/modules/authentication/README.md). The last administrator who loses every
factor is reset on the server with `factors:reset <email>`.

## Keeping the harness up to date

The template's own machinery (the checks, lint rules, `qa`, the dev scripts and the CI scripts) lives in
`harness/`. A project does not edit it; its own rules go in its own folders. `harness/VERSION` says which
release it is at.

```sh
TEMPLATE_REMOTE=https://github.com/RasmusGodske/laravel-rust-template npm run harness:update            # the newest release
TEMPLATE_REMOTE=https://github.com/RasmusGodske/laravel-rust-template npm run harness:update -- v0.3.0  # a given release
```

This replaces `harness/` with the release's, on a new branch `harness-update-<tag>`, in one commit, and
fails if anything outside `harness/` changed. Review it, then open a pull request. The address of the
template is read from the environment and is never written into the project.
