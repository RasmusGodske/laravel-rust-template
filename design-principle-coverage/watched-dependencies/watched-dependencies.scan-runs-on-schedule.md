---
status: checked
check: scheduled-scan
version: 1.0.0
---

`.github/workflows/scheduled-scan.yml` runs the same two scanners every day through the same script, so an advisory published while nobody pushes is caught.
