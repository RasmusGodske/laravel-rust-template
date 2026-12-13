---
title: Security
description: Authorization, input, secrets and what leaves the app. The judgement a check cannot make.
triggers: ["src/**/*.rs", "database/**/*.rs", "resources/js/**/*.vue", "Dockerfile", ".github/**"]
---

# Security

The mechanical parts are checks (SQL from strings, secrets, headers, route spaces). This lens is for the rest.

## Points

1. Every new way to read or change data goes through the module's on-behalf service, which asks its authorization service; nothing returns data on its own.
2. A new authorization rule says who may act in terms of the actor's principal, and does not trust a value the request carries (an id, a role, a flag in the body).
3. A new public endpoint (public space, webhook, OAuth, MCP) limits what an unauthenticated caller can learn, including whether an email, token or id exists.
4. A new secret, token or link is stored only as a hash, shown once if it is shown at all, expires, and works once where it should.
5. A new view struct or tool result contains only what the reader may see, and no field a person would not expect to leave the server.
6. A new outside call (HTTP, mail, provider) goes through an interface with a fake, and does not follow a redirect or accept a response from a place it should not.
7. A new log line, error message or activity entry holds ids, never names, emails, tokens or other personal data.
