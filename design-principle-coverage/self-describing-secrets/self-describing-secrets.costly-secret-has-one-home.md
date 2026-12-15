---
status: not-yet
version: 1.0.0
---

Needs a real deployment: the template names no secret store. `secrets.json` says where each costly secret (`APP_KEY`) should live and that there is one home with copies rebuilt from it, but the home exists only once a project picks its store. Closes when a project's list names the store and its entries.
