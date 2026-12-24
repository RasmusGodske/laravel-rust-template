---
description: The app's own text in several languages. Every module keeps its Fluent files in its own `translations/` folder; the backend reads them (emails, refusal messages, flash messages) and a generator hands the same files to the frontend.
level: foundation
depends_on:
  - crate: fluent-bundle
    reason: Formats Fluent messages, with each language's plural forms.
  - crate: unic-langid
    reason: Language tags (`da`, `pt-BR`) for the bundles.
---

# Translation

The app translates **its own text** only (buttons, menus, labels, emails, error messages). Content people write is each application's
own topic.

- **Fluent.** One `translations/<language>.ftl` per module and language (`src/modules/car/translations/da.ftl`). English (`en`) is
  the source language. Keys start with the module's path (`car-index-title`, `identity-user-profile-save`), so a key names its
  owner and never clashes; deleting a module deletes its texts.
- **Compiled in.** `build.rs` embeds every file, so the image needs nothing beside the binary.
- **Plurals** are each language's own (CLDR), written in the message with a selector; code only passes the number:
  `cars-count = { $count -> [one] { $count } car *[other] { $count } cars }`.
- **Which language.** In this order: a person's own setting (the template has no such setting yet: a project that adds one passes it
  to `TranslationLanguageQueryService::choose`), then the browser's `Accept-Language` only when `APP_LANGUAGE_FROM_BROWSER` is on (off by default: everyone is spoken to in `APP_LANGUAGE`, default `en`), then `APP_LANGUAGE`. The middleware
  `set_translation_language` decides once per request, puts it on the request's context and answers `Content-Language`.
- **Never fails.** A message missing in the wanted language is shown in English; a key missing everywhere is shown as the key (and
  logged); formatting never panics. The checks make both cases impossible to merge: see [translations](../../../../../../../docs/translations.md).
- **The frontend** gets the same files through the generator (`npm run types:generate`).
