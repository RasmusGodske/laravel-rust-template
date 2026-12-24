---
status: checked
check: app-version-test
version: 1.0.1
---

The running app answers `GET /api/version`, sends `X-App-Version` on every response, puts `app_version` on every log line of a request and logs it at start; the image sets `service.version` for the error tracker. A test asserts the endpoint and the header; the log context and the tracker attribute are not asserted by a test.
