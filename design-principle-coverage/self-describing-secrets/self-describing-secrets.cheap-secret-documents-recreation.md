---
status: checked
check: secrets-list
version: 1.0.0
---

Every entry of `secrets.json` has a `rotate` field, which for a cheap secret (a repository secret minted in a tool's settings) says how to make a new one; the `secrets-list` check fails on an entry without it. It does not read the place the value is used.
