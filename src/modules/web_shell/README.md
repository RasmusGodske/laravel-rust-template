---
description: "The frame around every web page. One shell per kind of page (public, app, admin, mobile), each owning its layout data, the data view that composes it and its Inertia middleware; the root shares only what every page needs, signed in or not."
level: feature
depends_on:
  - module: identity/actor
    reason: The user menu is composed for the Actor of the request.
  - module: identity/authentication
    reason: The shared props are composed for the actor the request's session or token stands for, when there is one.
  - module: identity/user
    reason: The user menu shows the signed-in person, and says whether they may reach the administration.
  - module: web_shell/admin
    reason: The shared layout is one variant per shell, and the admin shell owns its variant.
  - module: web_shell/app
    reason: The shared layout is one variant per shell, and the app shell owns its variant.
  - module: web_shell/mobile
    reason: The shared layout is one variant per shell, and the mobile shell owns its variant.
  - module: web_shell/public
    reason: The shared layout is one variant per shell, and the public shell owns its variant.
  - module: support/runtime/translation
    reason: Every page is told the language of the request, so the frontend picks its texts by it.
---

# Web shell

Every web page is framed by one shell, and the route decides which: `/auth`, `/dev` and the root are the **public** shell
(no user), `/app` the **app** shell, `/adm` the **admin** shell and `/mobile` the **mobile** shell. Each lives in its own nested
module with its layout view data, the data view that composes it from other modules' query services, and its Inertia
middleware (`in_<shell>_shell`), attached once to its prefix in the web barrel, says which routes it frames. The shell's data
reaches the page as one shared prop, `shell`, a union tagged with `kind`, which the root composes lazily when the page renders by
asking the shell the route's group named; the frontend picks the layout from it. (The root owns the one Inertia middleware: Inertia
keeps only the innermost of nested ones, see `docs/framework-gaps.md`.)

This module's own shared data is only what every page needs whether or not anyone is signed in: the one-time message
(`status`). Validation errors are Inertia's own. The error page lives here too. `modules/breadcrumb` is the trail type each
page carries.
