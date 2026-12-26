---
description: Signing in with a single-use link sent to the person's email. The link proves they control the address.
level: platform
depends_on:
  - module: identity/actor
    reason: Its on-behalf services act for an Actor (a guest is the anonymous one).
  - module: identity/authentication/factor/email_link
    reason: The link itself (made, mailed, used once) is the email link factor's; this method says who may use it.
  - module: identity/user
    reason: The method points at a user, found by email.
  - module: web_shell/breadcrumb
    reason: Its confirm page carries the breadcrumb trail type.
  - module: support/runtime/action_check
    reason: Its authorization answers and rules about the thing itself are action checks.
  - module: support/runtime/web_areas
    reason: A redirect, a link or a mail address is the path of a route found from its handler, or an area's front door, so no path is written out.
  - module: support/runtime/translation
    reason: The magic-link confirm page and the expired-link message are translated.
  - module: support/runtime/outbound_mail
    reason: "Whether the mail is really sent decides whether the method works."
  - module: identity/authentication/sign_in_registry
    reason: "It registers once: the settings line, enrolling a new account and forgetting a user."
  - module: identity/authentication/sign_in_setting
    reason: "Whether the magic link method is switched on is a sign-in setting."
---

# Magic link

- Asking for a link always gets the **same answer**, whether or not the email belongs to a user.
- A link works **once** and expires within `AUTH_LINK_MINUTES`. Opening it only shows a confirm page;
  signing in happens on the button, so a mail scanner that fetches links does not use them up.
- The link is made, mailed and used by [email link](../../../factor/modules/email_link/README.md); this method keeps the enrolment, the pages and who may sign in this way.
- The method row (`magic_link_sign_ins`) says a user may use it; erasing a user deletes it.
