---
description: "The dependency-exceptions check (R24): every ignored vulnerability finding states a reason and an end date, and once the date has passed the build fails again."
---

# dependency-exceptions (R24)

**The build fails when:** every ignored vulnerability finding states a reason and an end date, and once the date has passed the build fails again.

## Why

An ignored finding with no end is a vulnerability nobody will look at again. A reason says why it is accepted; an end date makes it come back on its own, and the build fails when it does.

## How to fix

say why the finding is accepted and until when (`effectiveUntil` in osv-scanner.toml, the scanner's name for it since it deprecated `ignoreUntil`; `until YYYY-MM-DD` in the reason of a deny.toml entry), or take the fixed version.

## Where it lives

`harness/checks/dependency-exceptions.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs dependency-exceptions`.
