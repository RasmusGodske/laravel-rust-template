---
title: Tests
description: Whether the tests prove the behaviour that changed, and cannot pass by accident.
triggers: ["src/**/*.rs", "tests/**", "resources/js/**/*.{ts,vue}", "harness/**"]
---

# Tests

That a test exists, runs and is deterministic is mechanical. This lens asks whether it proves anything.

## Points

1. A change in behaviour has a test that fails without the change: the diff shows an assertion about the new behaviour, not only that code runs.
2. A new rule that a check enforces has a fixture that breaks the rule and a test that shows the check catching it.
3. A test asserts the outcome (what a person or another module sees), not the steps taken to reach it.
4. A test sets up its own data through the module's services and does not depend on another test's leftovers or on the order tests run in.
5. A fix for a bug comes with a test of the bug, written so it would have failed.
6. A new job has a test that runs it twice and compares; a new page has fixtures typed against its props and a test rendered from them.
