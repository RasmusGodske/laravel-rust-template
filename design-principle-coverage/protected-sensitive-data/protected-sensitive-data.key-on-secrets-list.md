---
status: checked
check: secrets-list
version: 1.0.1
---

`APP_KEY` is on `secrets.json` with what it protects and a pointer to the rotation steps in `docs/protected-data.md`; the `secrets-list` check fails the build if the configuration asks for a key the list does not name.
