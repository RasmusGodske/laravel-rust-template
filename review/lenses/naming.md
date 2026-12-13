---
title: Naming
description: Names that say what a thing is and does, in one vocabulary.
triggers: ["src/**/*.rs", "resources/js/**/*.{ts,vue}", "docs/**", "review/**"]
---

# Naming

Naming is judged by reading. Nothing here is mechanical, so nothing here is a check.

## Points

1. A new name says what the thing is or does without a comment: no `data`, `info`, `manager`, `handler2`, no abbreviation a newcomer would not know.
2. The same concept has one name across the Rust, the TypeScript and the docs; a new word is not introduced for something that already has one.
3. Functions that change something start with a verb that says what they change; functions that only read do not suggest a change.
4. A view struct is named for the view it serves (`CarIndexViewData`), a service for the thing it serves (`CarOnBehalf`), an event in the past tense (`car.created`).
5. A boolean, a count and a collection are named so the type is guessable from the name.
6. Error and message texts name the problem and what to do, in the words the user or the next developer uses.
7. A service's name says what it provides, and it provides only that: the and-test (can you say what it does without "and"?) holds; `CarService`, `CarManager`, `CarHelper` fail.
8. A top-level module passes the one-obvious-place tests (deletion, serving, naming), and each nested module serves its parent only; technical plumbing sits in `support`, placed by what breaks if you delete it (runtime, testing, development).
