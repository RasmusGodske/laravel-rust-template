---
description: "How browser tests are written here with Playwright. The rule that defines them is the page object, and a test never reaches into the page's HTML."
---

# Browser tests

Browser tests are Playwright specs that drive the running app: the built image in CI, `npm run dev:start` on a laptop.
`npm run test:browser` runs them; `npm run test:browser:built` builds the image, seeds it and runs them the way CI does.

The defining convention is the **page object**: one class per page, mirroring the Vue page and its components, so every
selector lives in one file and survives a redesign. A test asks a page object to act and to assert; it never touches the
page's HTML. The `tests-mirror-modules` check fails on a spec that does.

- [Creating browser tests](creating-tests.md): where a test goes, the smoke test every page has, and a flow.
- [Creating page objects](creating-page-objects.md): reading the Vue page, selectors in order of preference, components.

Where things live:

| What | Where |
| --- | --- |
| A page's tests (its smoke test and any other) | `tests/modules/<module>/browser/pages/<Page>/` |
| A page's page object | beside them: `<Page>Page.ts` |
| A part of a page that pages share, as a Vue component | `tests/modules/<module>/browser/components/<Name>.ts` |
| A user flow, a click-through from start to end across pages | `tests/browser/<flow>.spec.ts` |
| What every test shares: the base classes, the sign-in | `tests/browser/support/` |
