---
description: "What a test needs to act as an MCP client: the OAuth flow by hand (register, authorize, trade the code for tokens) and one tool call. Talks to the app over HTTP only; used by tests only."
level: tooling
depends_on:
  - crate: base64
    reason: The PKCE challenge is base64url of a SHA-256 digest.
  - crate: sha2
    reason: The PKCE challenge is base64url of a SHA-256 digest.
---

# MCP client

The test side of an MCP connection. It knows the protocol (OAuth with PKCE, JSON-RPC) and the app's public URLs, never a domain's code.
