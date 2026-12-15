---
description: "The frame of the administration: its own navigation and the user menu. Attached only behind the sign-in and admin checks."
level: feature
depends_on:
  - module: identity/actor
    reason: The layout is composed for the actor of the request.
  - module: identity/user
    reason: The user menu shows the signed-in person.
  - module: support/runtime/web_areas
    reason: The navigation's links are the paths of routes, found from their handlers.
  - module: identity/user
    reason: The navigation links to the users list, found from its handler.
  - module: identity/service_account
    reason: The navigation links to the service accounts list, found from its handler.
  - module: support/runtime/translation
    reason: Its messages, labels and refusals are translated into the language of the request.
---

# Admin shell

The shell of `/adm`. Its middleware, `in_admin_shell`, is attached once, in the web barrel, after the sign-in and admin checks. It owns what its layout needs (`data/`), composes it from other modules' query services (`data_views/`) and
hands it to the root's shared `shell` prop (the root asks it when the page renders), and says which routes it frames with one middleware (`middleware/`). Navigation entries are paths found from handlers, never written out.
