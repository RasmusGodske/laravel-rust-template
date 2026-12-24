---
description: "The page of settings for the whole service, a grid of cards, for administrators. The module owns nothing but that page: every card is handed to it by the module whose settings it opens."
level: platform
depends_on:
  - module: identity/actor
    reason: "Every card is asked for as the actor of the request, and a module may show a card to some actors and not to others."
  - crate: inventory
    reason: "A module registers its card the way a module registers who may see entries about its subjects."
  - module: support/runtime/action_check
    reason: "Whether an actor may open the settings is answered with an action check."
  - module: web_shell/breadcrumb
    reason: "Its page carries the breadcrumb trail type."
  - module: support/runtime/translation
    reason: "The page's own words are translated."
  - module: support/runtime/web_areas
    reason: "The first step of the trail of a page that hangs under Settings finds the settings page's address from its handler."
---

# Settings

A page of cards at `/app/settings`: an icon in a round tile, a name and one line for each, and each card is a link to the page of one kind
of setting. The module knows no setting. A module that has settings registers a `SettingsCardHook` (the card it shows an actor, or none); the page
asks every hook in the order the cards give (`order`, then the title) and draws what comes back.

- **A module that is deleted takes its card with it**, because the card is registered where the module lives; the other pages keep working when it
  is the *card* that goes. **Deleting this module** takes a few more edits, which the compiler lists: the card registrations of `identity/user` and `identity/service_account`, the access answer of `identity/user`, the trail's first step of the pages that hang under Settings, and the Settings entry of `web_shell/app`'s navigation.
- **Who sees it.** Whoever a registered `SettingsAccessHook` says may: the module that knows who administers registers that answer where it lives (the user module does: administrators), so this module knows no roles, and the entry in the navigation asks the same question of the settings module, so the entry and the page cannot disagree. A card may still be left out
  for an actor the module says may not open its page.
- **Nothing here is specific to one service.** The module shows no card of its own: the cards on the page are the ones the modules of the app hand it.
- A card holds: a `key` (stable, for tests), the `title`, one line of `description`, the name of an `icon` from the stock set's icon library
  that the page knows (a name it does not know draws the settings icon), the `href` (the path of a route found from its handler, never written out)
  and, if the module wants, a `count`.

A page that hangs under Settings (a list of the people, say) starts its trail with `SettingsBreadcrumbQueryService::crumb()`: the word and the address are this module's, so no other module writes either.
