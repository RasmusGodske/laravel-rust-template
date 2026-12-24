---
status: checked
check: version-from-pipeline
version: 1.0.1
---

An app made from the template is deployed and nothing depends on it, so it takes a calendar version, `YYYY.MM.DD.N`, from the release workflow (see `docs/versioning.md`). The same `version-from-pipeline` check holds it; nothing yet checks that a project did not swap the pipeline for something else.
