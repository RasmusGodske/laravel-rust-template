---
description: "The breadcrumb trail every page carries in its typed props, built by the backend so it cannot drift from the routes."
level: foundation
depends_on: []
---

# Breadcrumb

Each page's props carry their breadcrumbs, so a page without them fails the type check. A trail is
a list of `Breadcrumb`: a label, and a link for every step but the last. Pages build theirs with
`Breadcrumb::link` and `Breadcrumb::current`.
