---
description: "Building a page object: read the Vue page, choose selectors in order of preference, compose component objects the way the Vue page composes components."
---

# Creating page objects

One page object per page, mirroring the Vue page and the components it uses. Follow these steps in order.

## 1. Read the Vue source

Read the page before writing its page object: `resources/js/domain-components/modules/<module>/pages/<Name>PurePage/` and the
components it uses. It tells you which controls exist, what they are labelled and what the page does. Do not guess a selector.

## 2. Put it in the page's folder

`tests/modules/<module>/browser/pages/<Page>/<Page>Page.ts`, extending `PageObject` (`tests/browser/support/PageObject.ts`).
It declares two things:

- `landmark`: what proves the page is the page: its `h1`, or the text it shows when it has no heading.
- `path`: where it is, when it has one address. A page with an id in its path is reached by acting (a click, a redirect), and
  its page object takes what identifies it in its constructor, as `CarShowPage` takes the car's name.

`visit()` opens the page and waits for the landmark; `assertLoaded()` is that wait. Nothing sleeps.

## 3. Selectors, in order of preference

1. **Role and accessible name**: `getByRole('button', { name: 'Save' })`, `getByRole('heading', { level: 1 })`. These are what a
   person and a screen reader see, and they survive redesigns.
2. **Label**: `getByLabel('Make')` for a form control. The `field(label)` helper does it.
3. **`data-testid`**, when there is no role or label to hold on to. Add it to the Vue page, where the context is known, and
   say so in the page object.
4. **Text**, as a last resort: it breaks when the copy changes.
5. **CSS classes: never.** They change with every redesign.

## 4. Components

A part of a page that other pages share is a Vue component, so it is a component object
(`tests/modules/<module>/browser/components/<Name>.ts`, extending `ComponentObject`). The page object composes it, as the Vue
page does: `AppLayout` is the app shell's frame, `new AppLayout(page).openNavigation('Cars')`. Do not copy a component's selectors
into each page object.

## 5. What a page object offers

Actions named for what a person does (`fill`, `save`, `startNewCar`), assertions named for what they show
(`assertListed`, `assertDescribedAs`), and `assertNoJavaScriptErrors()` from the base class. It offers no raw locator to a
test: if a test needs to know something, the page object gets a method that says it.

## Checklist

- [ ] I read the Vue page and its components.
- [ ] The file is `pages/<Page>/<Page>Page.ts` and declares `landmark` and `path`.
- [ ] Selectors are roles and labels; no CSS class anywhere.
- [ ] A shared part is a component object, not copied.
- [ ] The page has a `smoke.spec.ts` that builds its own data and calls `assertNoJavaScriptErrors()`.
