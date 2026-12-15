---
status: checked
check: secret-scanner
version: 1.0.0
---

gitleaks scans the whole history in the `security` job of `.github/workflows/ci.yml`, which runs on every pull request and push; the `secret-scanner` check fails when the step or a trigger goes, or an allowlist entry has no reason (there is none today).
