---
description: Signing in with an email and a password, and setting or resetting the password. The hash lives in its own table, never on the user.
level: platform
depends_on:
  - module: identity/actor
    reason: Its on-behalf services act for an Actor (a guest is the anonymous one).
  - module: identity/user
    reason: The method points at a user, found by email.
  - module: support/runtime/outbound_mail
    reason: A reset link is sent by email.
  - module: web_shell/breadcrumb
    reason: Its reset page carries the breadcrumb trail type.
  - module: support/runtime/action_check
    reason: Its authorization answers and rules about the thing itself are action checks.
  - module: support/runtime/web_areas
    reason: A redirect, a link or a mail address is the path of a route found from its handler, or an area's front door, so no path is written out.
  - module: support/runtime/translation
    reason: The reset-password page's labels and hints are translated.
  - module: identity/authentication/sign_in_registry
    reason: "It registers once: the settings line, a new account's password, forgetting a user and the password as a credential of their own."
  - module: identity/authentication/sign_in_setting
    reason: "Whether the password method is switched on is a sign-in setting."
---

# Password

- The hash is in `password_sign_ins`, one row per user. The `users` table has no password column.
- A wrong password and an unknown email give the **same answer**, and take about the same time
  (a dummy hash is checked when the email is unknown).
- A reset link is single-use and expires within minutes; using it sets the new password and the
  person then signs in as usual.
