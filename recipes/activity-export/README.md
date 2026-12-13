---
description: Admins download what one actor did as a CSV file, from the same entries the activity page shows. The small recipe that proves the recipe loop end to end.
version: 1.0.0
needs: {}
conflicts-with: {}
tools:
  cargo: builds and tests the Rust code
  node: runs the structural checks
human-steps: {}
---

# Activity export

An admin who looks at what a user, a token or a job did on `/adm/actors/{id}/activity` can also download it:
`GET /adm/actors/{id}/activity-export` returns the same entries as a CSV file.

**When you'd want it:** an admin has to hand an actor's history on (to the person, to an auditor, to a spreadsheet).
**Skip it** when the activity page is all anyone needs.

What it adds:

- the CSV is written by a pure type in the user module (`data/activity_csv.rs`), which neutralises a cell a spreadsheet would run as a formula;
- a data view and a handler, the same two-step the activity page uses, so the export shows exactly what the admin may see and nothing more;
- one route and one test (a normal user is refused).

It needs nothing from you: no accounts, no secrets. It touches only `identity/user`.

How to apply it: [steps.md](steps.md). What changed between versions: [CHANGELOG.md](CHANGELOG.md).
