---
description: What recipes are (optional extras for a project made from the template), how they are laid out, versioned and applied, which recipes exist, and how to write one.
---

# Recipes

The template is a good starting point, not a framework: nothing forces a project to follow it. A **recipe** is an optional extra the
base template does not carry (so it stays small): a second sign-in method, the mobile shell, multi-tenancy. A recipe is a folder of
instructions, example code and tests that an agent applies to a project. **Updating a project to a newer template, or adding a recipe,
is always a person's decision**, never automatic.

You do not read these folders to use them. Open Claude Code in the project and ask: the skill
[`template-recipes`](../.agents/skills/template-recipes/SKILL.md) lists the recipes, applies one or more, and catches the project up to
a newer template version. `just recipes` and `just catch-up` start it; `just apply-headless <names>` runs it with no person around,
collecting the steps only a person can do into the pull request.

## The recipes

| Recipe | Version | When you'd want it |
| --- | --- | --- |
| [activity-export](activity-export/README.md) | 1.0.0 | An admin has to hand an actor's activity on as a CSV file. |
| [mobile-app](mobile-app/README.md) | 1.0.0 | The app should be in the App Store and Google Play, with push notifications, biometric sign-in and links that open it. |

## How a recipe is laid out

```
recipes/<recipe>/
  README.md     what it adds and when you'd want it; front matter: version, needs, conflicts-with, tools, human-steps
  steps.md      the instructions an agent follows
  reference/    example code for the tricky parts, at the paths it has in the template
  tests/        tests copied into the project, at the paths they have under its tests/; they must pass
  CHANGELOG.md  per version: what changed, and how to update a project that has it
```

- **Versions.** A recipe has its own semantic version and changelog. The template's `CHANGELOG.md` covers the base only, and says in
  one line when a recipe moves, pointing at that recipe's changelog. There are no snapshots: a recipe version is that folder at the
  template tag that shipped it, and the recipe's changelog says which tag.
- **Tools.** `tools` lists what the recipe needs installed; the dev container cannot rebuild itself from inside, so a missing tool
  is a human step.
- **Human steps.** `human-steps` lists what only a person can do (create an account, save a token, install an app). The person hears
  them at the start, and a headless run puts them in a checklist in the pull request.
- **Needs and conflicts.** A recipe names the recipes it `needs` and those it `conflicts-with`, and is written knowing others exist.
- **Several together.** The skill reads every chosen recipe first and plans how they fit; one run is one pull request, with a commit per
  recipe. Every applied recipe's tests and all existing checks must pass at the end. One at a time stays possible.
- **Recorded.** `template-origin.json` in the project says which template and version it came from and which recipe versions it applied.
  It is a default: delete it and the skill asks which version you started from.

Each recipe is proven alone: testing every combination is out of scope; a combination is proven when a derived
template is made from it.

## Writing a recipe

1. **Make it work in the template first**, on a branch, with its tests, and see `npm run qa` pass. Then move the code out.
2. Make `recipes/<name>/` as above. `reference/` holds whole new files at their template paths (copy and adapt beats a long description);
   `steps.md` says what to register, edit and run, in order, in the project's own layout ("if the project moved this, use the new
   place"), and what to do when a precondition is missing.
3. Write the README so a person can decide: one paragraph on what it adds, **when you'd want it, when to skip it**, and what it needs from them.
4. Declare `tools`, `human-steps`, `needs` and `conflicts-with` honestly; start the version at `1.0.0` and write the first changelog entry.
5. List it in the table above and add one line to the template's `CHANGELOG.md`.
6. Prove it: apply it with the skill, headless, to a fresh copy of the template, and show the project's checks and the recipe's tests pass.
   The `recipes` check keeps this folder consistent.
7. A change to a recipe is a new version: bump `version`, add a changelog entry that says how to update a project that has it.

A recipe is not a skill: a skill per recipe would clutter every agent's list, and recipes carry code and tests.
