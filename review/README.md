---
description: The lenses the reviewer looks through, what a lens file holds, and how to add one.
---

# Review lenses

A lens is a markdown file in `lenses/` with this frontmatter:

```yaml
---
title: Acting on behalf
triggers: ["src/modules/**/*.rs"]   # the changed files that make this lens apply (globs)
---
```

and a section `## Points` with a **numbered** checklist. Each point says what must hold, in one sentence a
reviewer can answer `followed`, `not_followed` or `not_applicable` by reading the diff. Points are judgement
only: anything a script can decide is a check in `harness/checks`, not a point.

The lenses: [security](lenses/security.md), [deep modules](lenses/deep-modules.md),
[acting on behalf](lenses/acting-on-behalf.md), [naming](lenses/naming.md), [tests](lenses/tests.md).
How a review runs is in [REVIEW.md](../REVIEW.md).

A lens does not set levels or rounds: the reviewer gives each failing point its level (blocker, should-fix, nice-to-have), and
[REVIEW.md](../REVIEW.md) says what each level and each round does. Write points so that a breach of one is a blocker only when
something breaks or is unsafe.

The UX decisions lens is tested on pictures: [what it is tested on](fixtures/ux-lens/README.md).
