---
description: "Pictures of connecting a company login to one's own account from Security, 31 Dec 2026: the ways to sign in with a Connect beside each provider, the provider that cannot be reached, and a person who must verify it is them first."
---

# Connecting a company login from Security, 31 Dec

A person whose account was made with a password cannot be taken over by the company login through an address alone (anyone could have signed up with that address). They connect it themselves: signed in, under *How you sign in*, *Ways to sign in*, each provider in use is listed under **Single sign-on** with a **Connect** or **Connected**. Connect is a form (a `POST`, so a link in a mail cannot start it): it goes to the provider and the way back links the provider's account to the person who pressed it.

- `connect-desktop`, `connect-phone`: one provider not connected (Connect), one connected (Connected). The provider is named beside each, so that two providers are told apart.
- `connect-cannot-be-reached-desktop`, `connect-cannot-be-reached-phone`: the provider cannot be reached when Connect is pressed. The person stays on *How you sign in*, told which provider and what to do, in the page's own message line, and nothing was linked.
- `connect-verify-first-desktop`, `connect-verify-first-phone`: the person last proved it is them long ago, so Connect is greyed and the page says "Verify it's you first." (the same rule as changing a factor).

The word is **Connect** and not Link or Add: it joins something that exists to the account (`new-thing-wording`).

## States of a provider's row

| State | What the row shows |
| --- | --- |
| Not connected, the person verified recently | the provider's name and **Connect** |
| Connected | the provider's name and **Connected** (no button) |
| Not connected, the person did not verify recently | **Connect** greyed, and the page's line "Verify it's you first." |
| The provider cannot be reached, or the account at it is another user's, or the way back was started by someone else | the page's line says which and what to do; nothing is linked |
| It worked | the page's status line says the account is connected |
| No provider in use | no Connect (the row is not there to connect) |
