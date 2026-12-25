---
description: "Cases the UX decisions lens is tested on: a picture of a page, and the answer the lens must give to the point that looks at the picture."
---

# What the UX decisions lens is tested on

Each folder is one case: a `picture.png` (a page as a person sees it, on the screen the name says) and an `expected.json` with the point of the lens (`../../lenses/ux-decisions.md`) and the answer it must give. A reviewer that is changed is run on these cases, and a case it gets wrong is a change that made the lens worse.

- `cut-table-on-a-phone`: a list that can grow, on a phone, drawn as a table that is cut off. **Point 8: not followed.** The review once passed such a picture; it must not.
- `rows-on-a-phone`: the same page with rows that say every fact. **Point 8: followed.**

A new case is added when the lens gets a picture wrong: put the picture and the right answer here before changing the lens.
