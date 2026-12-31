---
description: "The MCP endpoint, its own route space. Its tool sets live in the modules (car's `handlers/mcp`), `src/routes/mcp` mounts them by hand into one server that lists only what the caller could ever use; this module holds who is calling and the OAuth server that lets a client connect."
level: platform
depends_on:
  - module: identity/actor
    reason: Every tool call acts as an Actor.
  - module: mcp/app
    reason: The `401` challenge names the address machines reach the metadata by, which the OAuth module owns (`OauthAddressQueryService`).
  - crate: laravel_mcp
    reason: The framework's MCP support, with the server, the tools and the streamable HTTP transport.
---

# MCP

- **Its own space.** `/api/mcp` runs the rate limit and `resolve_bearer_actor` (the authentication module's junction for token ways in), which answers an
  unauthenticated call with `401` and a `WWW-Authenticate` header that points a client at the OAuth server's metadata.
- **Two ways in.** A person connects an MCP client by signing in through the browser (see
  [app](modules/app/README.md)); the connection is an MCP app that acts for them. A service account connects with its API token.
- **Who is calling.** `McpActorResolutionService::actor_for` (`services/`) is what every tool asks first; the tool then calls its module's on-behalf service.
- **Tools live in their module**, in `handlers/mcp/` (one tool per file, `mod.rs` is the tool set). `src/routes/mcp/server.rs`
  mounts each tool set by hand into the one server, and each tool's `should_register` asks its module's on-behalf service (the "any" check), so the server
  lists only the tools the caller could ever use. Nothing is discovered; a check fails on a tool set that is never mounted.
- **A tool is one call** to the module's on-behalf service. Access and activity work as they do for a handler:
  an entry made through a tool names the MCP app as performer and the person as principal.
