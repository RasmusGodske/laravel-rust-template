---
description: "How a person connects an MCP client. The app is the OAuth server (the MCP authorization spec: discovery, dynamic client registration, authorization code with PKCE); each connection becomes an MCP app with its own identity, acting for that person, and revocable."
level: platform
depends_on:
  - module: identity/actor
    reason: A connection authenticates as an Actor whose performer is the MCP app and whose principal is the person.
  - module: identity/user
    reason: A connection stops with its user (disabled or erased).
  - module: web_shell/breadcrumb
    reason: Its consent page carries the breadcrumb trail type.
  - module: activity
    reason: Connecting and revoking an app write entries.
  - crate: sha2
    reason: Codes and tokens are stored only as hashes (and PKCE is SHA-256).
  - crate: hex
    reason: Hashes are stored as text.
  - crate: base64
    reason: PKCE challenges are base64url.
  - crate: inventory
    reason: The module registers who may see entries about its subjects.
  - module: support/runtime/action_check
    reason: Its authorization answers and rules about the thing itself are action checks.
  - module: support/runtime/web_areas
    reason: A redirect, a link or a mail address is the path of a route found from its handler, or an area's front door, so no path is written out.
  - module: support/runtime/translation
    reason: The consent page that connects an outside app is translated.
---

# MCP apps

A person signs in to the browser with their own login, then approves an MCP client on a consent page
(`/oauth/authorize`). The client gets a short-lived access token and a refresh token; the module keeps
only their hashes, in one `mcp_apps` row per connection. That row is the MCP app: its id is the
**performer** of everything the client does, and the person is the **principal**, so every action is
checked and logged as them, with the app named.

- A person sees their connected apps on the security page and revokes one there: its next call is refused.
- Codes are single-use and live ten minutes; access tokens an hour; refresh tokens thirty days, rotated.
- Only public clients with PKCE (`S256`) are accepted; redirect URIs must match the registered ones.
- A service account connects with its API token instead (see `identity/api_token`).
- **Two addresses.** The metadata an app discovers (the resource, the issuer, the token and registration endpoints) is built from `MCP_PUBLIC_URL` when it is set, and from `APP_URL` when not (`OauthAddressQueryService`); the consent page, which a person's browser opens, is always at `APP_URL`. So a service people reach privately can have its machine paths open on another address.
