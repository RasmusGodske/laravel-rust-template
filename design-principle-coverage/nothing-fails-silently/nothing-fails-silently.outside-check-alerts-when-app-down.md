---
status: not-yet
version: 1.0.0
---

`.github/workflows/uptime.yml` asks `/health` every five minutes and opens an issue after three failures, but it runs on GitHub, the same provider as the code, and does nothing until `PRODUCTION_URL` is set. Closing it: set the variable, and put a check at a separate monitoring provider on the same address that alerts the channel in docs/errors.md.
