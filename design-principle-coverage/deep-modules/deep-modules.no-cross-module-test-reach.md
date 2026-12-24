---
status: checked
check: [tests-build-data-through-services, compile-fail-tests]
version: 3.0.1
---

Tests build another module's data through its on-behalf services or a fixture on its public surface (`user_with_password`
in identity's `testing` module, which itself goes through the registration and password services). The
`tests-build-data-through-services` check fails a test that uses a module's `models`, `factories` or `queries`, runs raw
SQL, or calls a write method on a table. Models and queries are private to their module, and the compile-fail cases prove the
compiler refuses a reach into them. It does not judge a fixture's own quality, and a read of a table to assert on it is allowed.
