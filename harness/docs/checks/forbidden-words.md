---
description: "The forbidden-words check (R10): no trace of a forbidden word in the tree, the commit history, the author names or the branch names."
---

# forbidden-words (R10)

**The build fails when:** no trace of a forbidden word in the tree, the commit history, the author names or the branch names.

## Why

These repositories belong to no company. The list of words that must not appear is kept outside the repository (an environment variable or a file), so the repository itself never names it; the scan reads the tree and the whole history, and is skipped where no list is set.

## How to fix

remove or reword the line; the word list (one word per line) is kept outside the repository, in FORBIDDEN_WORDS or FORBIDDEN_WORDS_FILE, and never committed.

## Where it lives

`harness/checks/forbidden-words.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs forbidden-words`.
