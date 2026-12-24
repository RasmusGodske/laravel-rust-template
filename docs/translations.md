---
description: How the app's own text is translated - Fluent files in each module, the generated frontend copy, the rules that keep every language complete, layout that follows the reading direction, and how to add a key or a language.
---

# Translations

The template translates **its own text**: buttons, menus, labels, headings, emails, flash and refusal messages. Content people write
(a course text, a message from HR) is not part of it; each application decides how to translate that.

## How it is built

- **Fluent.** Texts are [Fluent](https://projectfluent.org) messages in `translations/<language>.ftl`, one folder per module, next to
  the code that uses them (`src/modules/car/translations/en.ftl`, `da.ftl`). The stock components keep theirs in
  `resources/js/stock-components/translations/`. English (`en`) is the source language; Danish (`da`) ships with the template.
  Deleting a module deletes its texts.
- **Keys** start with the owner's path, dashes for slashes: `car-index-new-car`, `identity-user-users-invite`, `stock-pagination-next`.
  A key is unique in the whole app and says where it lives.
- **One source, generated to the frontend.** `npm run types:generate` copies each module's files into its frontend folder as
  `generated/translations.ts` (the stock components': `lib/generated/index.ts`), with the module's keys as a type. `npm run types:verify`
  fails when the copy is stale. The backend reads the same files, compiled into the binary by `build.rs`.
- **Plurals** follow each language's own forms (CLDR) and are written in the message; code only passes the number:

  ```ftl
  period-grid-changes = { $count ->
      [one] { $count } change
     *[other] { $count } changes
  }
  ```

- **Which language.** The server decides once per request: a person's own setting when a project has one, then the browser's
  `Accept-Language` only when `APP_LANGUAGE_FROM_BROWSER` is on (default off), then `APP_LANGUAGE` (default `en`). It sends the language as the shared prop `language`, and `ComponentEnvironmentRoot`
  puts it on the page: `lang` and `dir` on its own container, and `environment.translate` for every component.
- **Never fails.** A message missing in a language shows English; a key missing everywhere shows as the key (and the backend logs it).

## Writing a page

```vue
<script setup lang="ts">
import { useTranslate } from '@/domain-components/modules/car/generated/translations';

const props = defineProps<CarIndex & { componentEnvironment: ComponentEnvironment }>();
const t = useTranslate(() => props.componentEnvironment); // only this module's keys are accepted
</script>

<template>
  <PageHeader :title="t('car-index-cars')" />
  <p>{{ t('car-index-count', { count: cars.length }) }}</p>
</template>
```

A pure page reads the translate function from the environment it was handed (so a fixture or a preview can speak any language); a
stock component that is not handed one uses `useInjectedTranslate()`. The connected twin never has text of its own beyond the page title
it passes to the layout.

In the backend: `TranslationQueryService::text_now("car-created", &[("name", name.into())])`, or `text(language, key, args)` in a job or an
email where the language is the recipient's.

## The rules that keep it true

| Rule | Where it fails |
| --- | --- |
| No plain text in a template outside a translation call (text between tags, `placeholder`, `title`, `aria-label`, `alt`, `label`, ...) | ESLint `template/no-plain-text` |
| Every key a page uses exists | the type check (`npm run types:check`): a module's `t` accepts only its own keys; and the `translations` check for the backend |
| Every language has every key of English, with the same variables | the `translations` check ([R35](../harness/docs/checks/translations.md)), naming the key and the language |
| No key that nothing asks for | the same check |
| Layout follows the reading direction (`ms-`/`me-`, `ps-`/`pe-`, `start-`/`end-`, `text-start`, `rounded-s`, `border-e`; never `ml-`, `pr-`, `left-`, `text-left`) | ESLint `template/no-physical-direction`, with no baseline |

## Adding a key (one agent run)

1. Write the message in the module's `translations/en.ftl`, then in every other `translations/<language>.ftl` of the module.
2. Run `npm run types:generate`. Use the key (`t('...')`, or the backend service).
3. `npm run checks` and `npm run qa` prove it.

## Adding a language (one agent run)

1. Pick the tag (`pt-BR`, `pl`, `uk`, `ar`). For every `translations/en.ftl` in the repository (`find src resources -name en.ftl`) write the
   sibling `<tag>.ftl` with every key, translated, keeping every `{ $variable }` and writing the plural forms the language has
   (<https://cldr.unicode.org/index/cldr-spec/plural-rules>).
2. Run `npm run types:generate` and `npm run checks`: the `translations` check names every key and language still missing.
3. Important text (safety instructions, anything legal) gets a native speaker's look once: Fluent keeps a comment above the message
   for that (`# reviewed: Anna, 2026-12-15`).
4. A language that reads from right to left (`ar`, `he`, `fa`, `ur`) works without changes to the pages, because layout is logical; the
   environment sets `dir="rtl"`. Numbers, charts and phone numbers do not flip: give them `dir="ltr"`. A directional icon (an arrow that
   means "forward") goes through `directionalIcon(environment, forward, back)` in `@/stock-components/lib/translate`.

## Seeing a page in two languages

`resources/js/stock-components/testing/renderArtboard.ts` renders a page in an environment of your choice; give it `locale: 'da'` and
`locale: 'ar'` side by side to look at both (the same page, the same data, two environments).
