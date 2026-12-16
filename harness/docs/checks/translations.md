---
description: "The translations check (R35): every module and the stock components keep complete, owned, used translation files."
---

# translations (R35)

**The build fails when:** a `translations/` folder has no `en.ftl`, a language lacks a key English has (or has one English lacks), a message uses other variables than English, a key does not start with its owner's path or is not unique, a message is not valid Fluent, a key that a page or the backend asks for is in no file, or a key is in the files and nothing asks for it.

## Why

The app's own text is written once, as keys, and translated in files that sit with the code that asks for it. A language that lacks a key shows English or a bare key to a real person; a key nobody asks for is a translation someone paid for in vain; a variable that one language drops breaks the sentence. The check keeps every language complete and every key owned, used and unique, so adding a language is a mechanical run an agent can do and prove.

## How to fix

Add the missing key to every language, or remove the key nothing uses, then run `npm run types:generate`. The steps, and how to add a language, are in [translations](../../../docs/translations.md).

## Where it lives

`harness/checks/translations.mjs`. Its test, `harness/checks/checks.test.mjs`, holds fixtures that break the rule and show this check catching it.
Run it alone with `node harness/checks/run.mjs translations`.
