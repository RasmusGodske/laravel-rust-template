---
status: not-yet
version: 1.0.0
---

Not built. What arrives from outside (web requests, the MCP endpoint, the git hosts' calls if there were webhooks) would be answered `503` with `Retry-After` while the switch is on. A middleware set once at the routes tree's prefix is the place (the routes check requires a route's stack to be set there).
