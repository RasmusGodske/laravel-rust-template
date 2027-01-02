---
name: first-time-setup
description: Guides a person through the one-time setup of a repository made from this template - the settings script (auto-merge, ruleset on main), Renovate, the review token and the first release - and checks each step where it can. Use when a repository is new, when asked to set it up, or when a pull request cannot auto-merge or the AI review is missing.
---

# First-time setup

A repository made from the template needs four things that only a person with administrator rights can do. The agents' GitHub App
cannot change repository settings (it gets a 403), so this skill **walks the person through them and checks each for itself where it
can**. Do not skip a step because it looks done: check it, then say what you saw.

Interactive: show the four steps first, then take them one at a time and wait for the person. Headless (no person is around): check
all four, and put each one that is not done into the pull request description or a Charter item waiting on the administrator, with the
exact command.

The one script, `scripts/setup-repository.sh`, does all four itself, for an administrator at a terminal: it checks `gh` is logged in as an
administrator (and helps with the login), reads the live state of every step, skips what is right ("auto-merge: already true"), changes
only what differs, waits (Enter checks again, `s` goes on, `q` stops) for what a person does elsewhere, and ends with what is done and
what is left. Closing the terminal is fine: running it again decides from the repository, not from a saved note. This skill is the same
walk with you at the person's side, and the checks you can make from a session that is not an administrator's.

Find the repository: `gh repo view --json nameWithOwner -q .nameWithOwner` (call it `<owner>/<repo>`). The settings it applies are in
`.github/repository-settings.json`; the script is `scripts/setup-repository.sh`.

## 1. The settings script (an administrator, once)

Applies, idempotently: allow auto-merge, delete head branches, squash merge only, and a ruleset on the default branch that requires the
checks named in `.github/repository-settings.json`, forbids deletion and force-push, and lets only repository administrators bypass.

Tell the administrator to run, with their own `gh` login (no clone needed):

```sh
gh api repos/<owner>/<repo>/contents/scripts/setup-repository.sh -H "Accept: application/vnd.github.raw" | bash -s -- <owner>/<repo>
```

`--dry-run` after `--` says what would change. For `RasmusGodske/laravel-rust-template` itself the repository argument can be left out.
**Check it:** `gh api repos/<owner>/<repo> --jq '{allow_auto_merge, delete_branch_on_merge, allow_merge_commit}'` says `true`, `true`,
`false`; `gh api repos/<owner>/<repo>/rulesets --jq '.[].name'` lists `main`. If the ruleset lists checks that no job has, the
`repository-settings` check of `npm run qa` says so first.

## 2. Renovate

Install the hosted Renovate app on the repository (https://github.com/apps/renovate, "scan and alert" is enough); `renovate.json` is
already in the repository, so it opens no onboarding pull request and creates the Dependency Dashboard issue instead.
**Check it:** the issue "Dependency Dashboard" exists (`gh issue list --search "Dependency Dashboard"`; an agent's app may not be allowed to
read issues: then ask the person to look).

## 3. The review token

The AI review needs the repository secret `CLAUDE_CODE_OAUTH_TOKEN`, a subscription token from `claude setup-token`:

```sh
gh secret set CLAUDE_CODE_OAUTH_TOKEN -R <owner>/<repo>
```

**Check it:** `gh secret list -R <owner>/<repo>` names it (needs administrator rights; otherwise ask the person, or open a draft-then-ready
pull request and see that `review` does not fail with "no secret saved"). The review runs only for pull requests of the owner and the
workspace agents' apps (`.github/workflows/review.yml` lists their numeric ids); add a new app's id there.

## 4. The first release

A release is a person's decision: after the first pull request is merged, Actions, Release, Run workflow on the default branch. It tags the
commit with the calendar version and builds the image. **Check it:** `gh release list` or `git ls-remote --tags origin` shows a tag. Only an
administrator can start it; say so and stop there.

## If `security` is red on the first run

The scan reads the advisories of today, and the template was cut earlier: a package of the development tooling may already be flagged. The one policy for
the Rust crates and the npm packages is `osv-scanner.toml` (there is no separate `npm audit`). Read each finding in the log. Where a fixed version exists,
take it (`npm update <name>`, a lock file change) unless Renovate's 14-day wait holds it back; then accept the finding in `osv-scanner.toml` with a reason
and an end date no more than the wait away, and the build is green until the fix may be taken. An "unmaintained" notice is told in the log and does not stop
the build (`harness/ci/osv-findings.mjs`); a finding of any other kind stops it. Do not lengthen an end date to make a build pass without a reason.

## When it is all done

Say what was checked and how, and what is left for whom. Do not record a step as done that you could not check; say "asked, not checked".
