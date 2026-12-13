---
description: Signing in with a single-use link sent to the person's email. The link proves they control the address.
level: platform
depends_on:
  - module: identity/actor
    reason: Its on-behalf services act for an Actor (a guest is the anonymous one).
  - module: identity/user
    reason: The method points at a user, found by email.
  - module: support/runtime/outbound_mail
    reason: The link is sent by email.
  - module: web_shell/breadcrumb
    reason: Its confirm page carries the breadcrumb trail type.
  - module: support/runtime/action_check
    reason: Its authorization answers and rules about the thing itself are action checks.
  - module: support/runtime/web_areas
    reason: A redirect, a link or a mail address is the path of a route found from its handler, or an area's front door, so no path is written out.
---

# Magic link

- Asking for a link always gets the **same answer**, whether or not the email belongs to a user.
- A link works **once** and expires within `AUTH_LINK_MINUTES`. Opening it only shows a confirm page;
  signing in happens on the button, so a mail scanner that fetches links does not use them up.
- The method row (`magic_link_sign_ins`) says a user may use it; erasing a user deletes it.
