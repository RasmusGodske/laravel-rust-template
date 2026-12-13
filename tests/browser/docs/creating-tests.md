---
description: "Writing a browser test: the smoke test every page has, a test of one page, and a user flow, with the data a test builds itself and the rules that keep tests from flaking."
---

# Creating browser tests

## Two kinds of test

1. **Tests of one page**, in the page's own folder inside its module's test folder:
   `tests/modules/<module>/browser/pages/<Page>/`. `<Page>` is the last part of the page's component (`car/Show` is `Show`).
   The folder is called `pages/` so that it can never be taken for a nested module, which sits under `modules/`.
2. **User flows**, in `tests/browser/<flow>.spec.ts`: a click-through from start to end across pages, whether it stays in
   one module or crosses several. Adding a car, editing it and finding both in the activity log is a flow, even though the
   car pages are one module's.

The `tests-mirror-modules` check keeps both in place and fails on a spec anywhere else.

## The smoke test every page has

Every page the app has (read from the generated page list) has a `smoke.spec.ts` in its folder. It loads the page **with
data the test builds itself** and asserts that the page raised **no JavaScript errors**. There is no single test that
visits every page: a failing page names itself.

```ts
test('the cars list loads, with a car the test made, without JavaScript errors', async ({ page }) => {
    await signInAsAdmin(page);
    const name = unique('Smoke car');
    const list = await new CarIndexPage(page).visit();
    await list.startNewCar();
    const form = new CarFormPage(page);
    await form.fill({ name, make: 'Volvo', modelYear: 1998 });
    await form.save();
    await list.visit();
    await list.assertListed(name, 'Volvo, 1998');
    await list.assertNoJavaScriptErrors();
});
```

The check fails, naming the page, when `smoke.spec.ts` is missing or never calls `assertNoJavaScriptErrors`.

## Data

A test builds what it needs through the app, with the page objects: it makes its own car, service account or token with a
`unique(...)` name, so it never meets another test's data and does not depend on the seed beyond the one admin login.
A page with an address nobody issues (a magic link, a reset link) is loaded with a token nobody issued: it renders its
"unusable" state, which is what the smoke test shows.

## Rules

- **Act and assert through page objects.** A spec that calls `page.locator`, `page.getBy...` or `expect(page)` fails the check.
- **Wait for what you need, never for time.** Page objects assert with Playwright's retrying `expect`; there is no `sleep`.
- **One reason to fail.** A test says in its name what it proves; a flow may take several steps, a page test takes few.
- **Do not wait for the network to be idle.** The development server holds a socket open, so it never is.
- **Test what a person can do**, not how the page is built. Rules and permissions are tested in the Rust tests; a browser test
  shows that the page, the controls and the app work together.

## Debugging

`npx playwright test -c tests/browser/playwright.config.ts --headed <file>` shows the browser; a failing run keeps a trace
(`npx playwright show-trace target/playwright-results/<test>/trace.zip`). For a quick look at a page, `npm run screenshot`.
