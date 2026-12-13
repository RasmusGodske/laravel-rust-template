---
status: checked
check: recipes
version: 1.0.0
---

The template itself is depended on by the projects made from it and carries a semantic version (`template-origin.json`, `CHANGELOG.md`, and each recipe's own); the `recipes` check fails when the changelog's newest entry and the recorded version disagree.
