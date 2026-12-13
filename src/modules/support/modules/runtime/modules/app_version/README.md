---
description: The running app knows which build it is and says so - in a version endpoint, on every response, on every log line of a request and when it starts. The version is set by the pipeline, never typed.
level: foundation
depends_on: []
---

# App version

A deployed app has one calendar version per build (`2026.12.14.3`), set by the release workflow. The workflow
passes it to the build as `APP_VERSION` (and the commit as `APP_COMMIT`); `build.rs` compiles both into the binary, so the
number a running app reports is the number of the code in it. A build outside the pipeline says `0.0.0-dev` and the commit `unknown`.

| Where | What |
| --- | --- |
| `GET /api/version` | `{"version": "2026.12.14.3", "commit": "<sha>"}`, public, no session |
| Every response | the header `X-App-Version` |
| Every log line of a request (and of the jobs it queues) | `app_version` in the request's context, beside the request id |
| Start | one log line: the version and commit that started |
| Error reports | the image sets `OTEL_RESOURCE_ATTRIBUTES=service.version=<version>`, so the traces and errors sent to the tracker carry it |

The version leads to the code through the git tag of the same name (`git show 2026.12.14.3`): see `docs/versioning.md`.

## Public surface

`AppVersion::current()`, `add_app_version` (the global middleware, attached in the routes tree), `AppVersionProviderService`
and `handlers::api::version`.
