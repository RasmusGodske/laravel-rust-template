---
description: "The areas of the web app and their one URL prefix each. The route barrels set the prefix from here, and a handler that must send someone to an area's front door asks here, so a path is written out once."
level: foundation
depends_on: []
---

# Web areas

An area is one part of the product with its own frame and its own protection: `/auth` (signing in, public), `/app` (signed in),
`/adm` (the old administration's addresses, which only redirect into the app), `/dev` (local tools), and in the mobile area `/mobile/auth` and `/mobile/app`. The URL tree is described
in `docs/paths.md`. The web barrel in `src/routes/web/mod.rs` and the mobile barrel under it set each prefix, from `WebArea`,
once. Public content has no area and sits at the root.

A handler redirects to a route of its own module with `Redirect::route(handler, params)`. It only asks here when it must send
someone to the front door of an area it knows nothing else about: after signing in, the front door of the signed-in area.
