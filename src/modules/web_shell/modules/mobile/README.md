---
description: "The frame of the pages for the phone, which are web pages: a bottom tab bar and, when someone is signed in, their menu. It serves both the public and the signed-in part of the mobile area."
level: feature
depends_on:
  - module: identity/actor
    reason: The layout is composed for the actor of the request, when there is one.
  - module: support/runtime/web_areas
    reason: The tabs' links are the paths of routes, found from their handlers.
  - module: car
    reason: A tab links to the cars list for the phone, found from its handler.
  - module: support/runtime/translation
    reason: Its messages, labels and refusals are translated into the language of the request.
---

# Mobile shell

The shell of `/mobile`. Its middleware, `in_mobile_shell`, is attached once, in the web barrel, to the whole mobile area, so it also serves
`/mobile/auth`, where nobody is signed in: the person is `None` there. The app is a progressive web app on the same Inertia
pages, so a phone page is a web page with a frame made for the phone.
