---
description: "The navigation-file check (R20): every navigation entry (sidebar or tab) is declared in the `config/web_shell_<shell>_navigation.rs` of its shell, `src/modules/web_shell/modules/<shell>/config/`, and nowhere else, and every page has breadcrumbs in its typed props."
---

# navigation-file (R20)

**The build fails when:** every navigation entry (sidebar or tab) is declared in the `config/web_shell_<shell>_navigation.rs` of its shell, `src/modules/web_shell/modules/<shell>/config/`, and nowhere else, and every page has breadcrumbs in its typed props.

## Why

Reading one file shows the whole sidebar, and a page's breadcrumbs come from the backend so they cannot drift from the routes.

## How to fix

add the entry to the navigation file of its shell (`src/modules/web_shell/modules/<shell>/config/web_shell_<shell>_navigation.rs`); give the page struct a `breadcrumbs: Vec<Breadcrumb>` field.

## Where it lives

`harness/checks/navigation-file.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs navigation-file`.
