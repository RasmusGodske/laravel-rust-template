---
description: "The frame of the signed-in app: sidebar navigation and the user menu. It requires a person, so it asks for the user and never shows a guest a menu."
level: feature
depends_on:
  - module: identity/actor
    reason: The layout is composed for the actor of the request.
  - module: support/runtime/web_areas
    reason: The navigation's links are the paths of routes, found from their handlers.
  - module: car
    reason: The navigation links to the cars list, found from its handler.
  - module: settings
    reason: The navigation links to the settings page, for administrators, found from its handler.
  - module: support/runtime/translation
    reason: The app layout's menu entries (personal settings, security, administration, sign out) are translated.
---

# App shell

The shell of `/app`. Its middleware, `in_app_shell`, is attached once, in the web barrel, after the sign-in check, so the actor is a person. It owns what its layout needs (`data/`), composes it from other modules' query services (`data_views/`) and
hands it to the root's shared `shell` prop (the root asks it when the page renders), and says which routes it frames with one middleware (`middleware/`). Navigation entries are paths found from handlers, never written out.
