---
description: "The frame of the pages anyone may open, signed in or not (sign-in, sign-up, error pages): no user, just the app's name."
level: feature
depends_on: []
---

# Public shell

The shell of `/auth`, `/dev` and the public content at the root. It never looks at the actor, so what a signed-in person sees
cannot leak into a page a guest can open. Its middleware, `in_public_shell`, is attached once, in the web barrel; its layout is the frontend's
`PublicLayout`.
