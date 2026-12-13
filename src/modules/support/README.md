---
description: Technical support no one would name as part of the product and that knows no domain - type generation, the network guard, test helpers, secure defaults, outbound mail and action checks - kept together, apart from the domains.
level: foundation
depends_on: []
---

# Support

The nested modules serve the whole application and no domain. Each has its own README, level and dependencies.

A module belongs here only if it never depends on a domain: a product user would not name it, it needs no domain's words or
data, and several domains use it without it knowing any. Anything that knows the actor, users or another domain nests in that
domain instead (job support, which knows no identity, now lives in `support/runtime/jobs`; sign-in test helpers in `identity/testing`).
