---
name: template-recipes
description: Lists the recipes of the app template this project was made from, applies one or more of them (multi-tenancy, the mobile shell, more sign-in methods, small extras), or catches the project up to a newer template version. Use when asked what recipes exist, to add one, or to update the project to a newer template. Never start it unasked: taking in the template is a person's decision.
---

# Template recipes

This project was made from a template that keeps optional extras (**recipes**) and a changelog. Staying current is optional and
always a person's decision; this skill does the work once they ask. It holds only the procedure: the recipes, their steps and the
changelogs live in the template and are fetched at the version you need.

**Interactive is the default.** A person is here: show your plan before you act, ask what only they know (the app name, a bundle
id), tell them the human-only steps (accounts, tokens, secrets, rebuilding the dev container) at the start, and check for yourself
that each is done before going on. **Headless** is when you were told no person is around: do everything you can, never wait for an
answer, and collect every human step and every open question into a checklist in the pull request description.

Never merge, never push to the default branch. Work on a branch and open a draft pull request; where the project has no remote or no `gh`, finish with the branch committed and the pull request description (what was done, how it was verified, the human-step checklist) as your last message.

## 1. Find the template

Read `template-origin.json`: `template.repository` (a git URL or a local path), `template.version` and `recipes` (name to the version
applied). If the file is missing or `repository` is empty, ask which template and which version the project started from
(headless: stop, and say in the pull request that the origin file must be written first). A fork may point at another repository.

## 2. Fetch it

```sh
git ls-remote --tags <repository> 'v*'                      # the versions that exist
git clone --quiet --depth 1 --branch v<version> <repository> "$(mktemp -d)"   # the template at one version
```

Work from the clone: its `recipes/README.md`, its `recipes/<name>/`, its `CHANGELOG.md`. Check first whether the clone of the newest
version holds a different `.agents/skills/template-recipes/SKILL.md` than this one; if so, say so and offer to update the skill first.

## 3. List

Read `recipes/README.md` and each recipe's `README.md` front matter. Show each recipe with its one line, its version, whether the project
has it (from `template-origin.json`) and whether a newer version exists.

## 4. Apply one or more recipes

1. Read **all** the chosen recipes completely (`README.md`, `steps.md`, `reference/`, `tests/`) before changing anything.
2. Check `needs` and `conflicts-with` against what the project has and what you are adding; a recipe is written knowing others exist,
   so plan how several fit together. Check `tools`: a tool the dev container lacks cannot be installed from inside it, so say what to
   rebuild. Collect `human-steps`.
3. Show the plan. Interactive: wait for a yes. Headless: continue.
4. On a branch `recipes/<names>`, follow each recipe's `steps.md`, one commit per recipe. Adapt to the project: it may have drifted from
   the template; keep its conventions and the checks it has.
5. Copy the recipe's `tests/` into the project. **Every applied recipe's tests and all the project's existing checks (`npm run qa`) must pass
   at the end.** Fix what fails; if you cannot, say exactly what, in the pull request.
6. Record each recipe in `template-origin.json` under `recipes` with the version applied.
7. Open a draft pull request: what was added, how it was verified, and the checklist of human steps still to do.

One recipe at a time is fine, for adding one months later.

## 5. Catch up to a newer template version

1. Ask which version (the newest by default). Read the template's `CHANGELOG.md` for every version after the project's, and the
   `CHANGELOG.md` of **only the recipes this project has** for the versions after the ones applied.
2. Show the plan: each entry, whether it applies to this project, and what you will change. A major version asks the project to change; say what.
3. Apply the entries' catch-up instructions on a branch, adapting to what the project looks like now. When the project and the template have
   drifted so far that this gets messy, say so: starting again from the template is the fallback, and that is the person's call.
4. Run `npm run qa`; update `template-origin.json` (`template.version` and each recipe's version); open a draft pull request with the human steps.

## Writing a recipe

For someone adding a recipe to the template: `recipes/README.md`, section "Writing a recipe".
