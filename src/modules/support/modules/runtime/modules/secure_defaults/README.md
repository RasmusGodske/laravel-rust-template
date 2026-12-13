---
description: The response headers every response carries - content security policy, HSTS, no sniffing, referrer policy and no framing by other sites - applied once, globally.
level: foundation
depends_on: []
---

# Secure defaults

One global middleware, `add_security_headers`, adds what the framework does not:

| Header | Value |
| --- | --- |
| `Content-Security-Policy` | `default-src 'self'`, scripts and styles from self (and Vite's dev server in `local`), no framing, no `<base>` or form posts to other sites |
| `Strict-Transport-Security` | two years, with subdomains, when `APP_URL` is `https` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | camera, microphone and geolocation off |
| `X-Content-Type-Options`, `X-Frame-Options` | the framework's own, kept |

The rest of the secure defaults live where they act: session cookies are `HttpOnly` and `SameSite=Lax`
(and `Secure` whenever `APP_URL` is `https`), ids in URLs are random UUIDs, API tokens are stored as
hashes and expire, sign-in links are single-use. `src/modules/support/modules/secure_defaults/` only holds the headers;
`tests/modules/support/modules/secure_defaults/` checks them all.
