---
description: "The application as an integration test builds it (testing environment, in-memory stores, fakes) and the mail helper tests share. Knows no domain; used by tests only."
level: tooling
depends_on:
  - module: support/testing/network_guard
    reason: Every test application boots with the network guard, so no test reaches the real network.
  - module: support/runtime/outbound_mail
    reason: A test reads the mail a flow sent from the fake inbox.
---

# Testing

`app::modules::support::modules::testing::configure()` is the test application; a test adds the environment it needs with `with_env`.
It knows no domain: helpers that sign in or create users live with the domain that owns them
(`identity/testing`). Helpers go through the modules' public services, never the database, so a test exercises the rules the app does.

Test-only support lives in nested modules here: the [network guard](modules/network_guard/README.md) that keeps a test
off the real network and the [MCP client](modules/mcp_client/README.md). `tests/` holds only tests.
