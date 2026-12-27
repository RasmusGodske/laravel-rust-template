---
description: "How a change is reviewed, by an agent or a person, through lenses: each a fixed numbered checklist run by its own small reviewer. The reviewer holds no rules of its own and checks only what no automated check can."
---

# Reviewing a change

A review checks that a change follows **this code base's own rules**, the ones written in
[docs](docs/modules.md), the module READMEs and the lenses below. The reviewer brings no rules of
its own: when a review misses something, the fix is a change to those rules, never a cleverer reviewer.

A review must give **the same answer on the same commit**. So it is a set of **lenses**
([review/README.md](review/README.md)): each is one thing a good reviewer looks at, written as a fixed,
numbered checklist with the triggers that say when it applies. One small reviewer runs per lens whose
triggers match the change, reads only the changed files (and what they point at), and answers every
point `followed`, `not_followed` or `not_applicable`, with the file and line. Nothing else is a finding.

The six lenses: [security](review/lenses/security.md), [deep modules](review/lenses/deep-modules.md),
[acting on behalf](review/lenses/acting-on-behalf.md), [naming](review/lenses/naming.md),
[tests](review/lenses/tests.md) and [UX decisions](review/lenses/ux-decisions.md) (a changed page held against the project's list of UX decisions).

## Levels: what blocks and what does not

Every finding names its level and one sentence on what happens if the change ships as it is:

| Level | Means | What happens to it |
| --- | --- | --- |
| **blocker** | breaks something or is unsafe: a bug, lost data, a security hole, the rule of a checked principle broken | must be fixed, in any round; it cannot be skipped and the round cap never lets it through |
| **should-fix** | works, but causes trouble later: a missing test, code in the wrong place, a principle broken | must be fixed, or skipped with a written reason the next round accepts or rejects |
| **nice-to-have** | naming, wording, small tidying | never blocks; reported in the comment, and a follow-up once the cap is reached |

Only a nice-to-have may pass unfixed. Every finding ends as **fixed**, **skipped** (with its reason), or **reported** (a nice-to-have);
after the cap, the should-fixes that are left end as **follow-ups**.

## Rounds: the review converges

A review is a series of rounds on one pull request, and nobody has to break the tie:

1. **Round 1** reviews the whole change, as above. Each finding gets an id (`<lens>-<point>:<file>`, shown in the comment).
2. **A later round** sees the last review (the comment the workflow posted holds its state) and the diff since it. It checks that each
   earlier blocker and should-fix is fixed or validly skipped, and may raise a **new blocker** only on a line the push added. It does
   not review the change again from scratch.
3. **Saying what a push fixes.** A push names the findings it fixes in its commit messages: `fixes <id>, <id>`. The reviewer checks every
   change against those findings. Code that is not part of a claimed fix is new code: the whole change gets a full review and the
   **round count starts over**. A push that names no finding gets the full review too. Pushing small changes early and something big in the
   last round gains nothing. The id is the whole id, as it stands on the `id:` line under the finding; a short one (`tests-1`) is read when it matches
   exactly one open finding, and when it matches none or several the comment says so in plain words, under "What the review could not read in the
   commit messages". What goes with a fix is part of it and does not restart the round: its tests, pictures and records under `docs/`, its
   translations, the scripts that take its pictures, and a new helper in the module of a claimed fix that the fixed code names. Main merged into the branch
   brings other people's files into the diff since the last review; they are not part of the change and are not reviewed.
4. **Skipping a should-fix.** The author writes a comment on the pull request: `skip <id>: <reason>`. The next round accepts or rejects the
   reason; a rejected skip stays open. A blocker has no skip. A skip is judged when the review job is re-run on the same commit
   (a re-run with a skip waiting is the next round), or by the next push.
5. **The cap.** After round 3, the should-fixes that are still open become follow-ups and no longer block; the comment lists them with the
   nice-to-haves, and the workflow keeps them in one open issue per pull request (`Review follow-ups from #N`). An issue, not a file in the
   repository, because nothing has to be committed to the branch and it stays open until someone does the work. Only an unresolved
   blocker still blocks.
6. **Right before merge** the workflow runs one more pass over the whole change that reports blockers only (`npm run review:run -- --final`).
   It runs as soon as the round itself is clean, so the last run before the merge always has it. Its blockers go into the state of the comment
   (the last marker in it), so that the next push can name them with `fixes <id>` like any other finding. It is told which should-fixes a round
   accepted a skip for, and may not turn one into a blocker unless it says what is new in the code since (`what_is_new`); without that, the point is dropped.

Locally the last run is kept in `.review/state.json`, so a second `npm run review:run` on a later commit is round 2; delete `.review` to
start over.

## What a review does not look at

Whatever a mechanical check decides: formatting, lint, types, tests, the structural checks and the
generated-code check (`npm run qa`). A reviewer never runs them and never answers from them. **When a
reviewer finds something a check could catch, that becomes a check**, and the lens point goes.

## How it runs

`npm run review:run -- --base origin/main` reviews the current branch:

1. **Plan** (no model): from the base, the head and the lenses' triggers it decides which lenses apply and
   which changed files each covers, and writes each reviewer's brief and diff (every line carries its line number)
   under `.review/`. The same commits give the same plan. `--plan-only` prints it.
2. **Review**: one reviewer per lens, with read access to the repository and nothing else, answers each numbered
   point. The answers are kept by the hash of what was asked, so the same commit gives the same findings on a second run.
3. **Fan in** (no model): the answers are merged into one report and one verdict. A point is a finding when it
   is `not_followed`; a lens that did not answer a point counts as a should-fix. The verdict is `pass` unless a finding is still open.

CI runs the same command when a pull request is opened ready or marked ready (`.github/workflows/review.yml`), on the
`pull_request` event only, for pull requests from a branch of this repository that the owner or the workspace agents' GitHub App
opened (the author's numeric user id is checked, so no one else's pull request reads the secret). It runs through Claude Code
(`claude -p`) and needs the repository secret `CLAUDE_CODE_OAUTH_TOKEN`, a subscription token from `claude setup-token`;
without it the job fails and says so. The token reaches the review step only, the comment is scrubbed of anything token-shaped
before a step with no secret posts it, and the reviewer has Read, Grep and Glob inside the checkout and no shell command or network.

## Changing how reviews work

Add a lens by adding a file under `review/lenses/` with its `triggers` and numbered points: the check
`review-lenses` fails on a lens without triggers or without numbered points. The reviewer command is set by
`REVIEW_COMMAND` (default `claude`), which is how the tests run the whole pipeline without a model.
