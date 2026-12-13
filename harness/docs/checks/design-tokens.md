---
description: "The design-tokens check (R5): pages and components colour with semantic tokens only: no raw palette classes, no token the theme does not have."
---

# design-tokens (R5)

**The build fails when:** pages and components colour with semantic tokens only: no raw palette classes, no token the theme does not have.

## Why

Colours come from semantic tokens so a theme can change in one file. A raw palette class bypasses the theme.

## How to fix

use a semantic token (bg-surface, text-muted-foreground...) from stock-components/styles/tokens.css; add the token there if the theme lacks it.

## Where it lives

`harness/checks/design-tokens.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs design-tokens`.
