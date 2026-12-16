---
status: checked
check: secrets-list
version: 1.0.0
---

`secrets.json` must state its `naming_order`; the `secrets-list` check fails without one. It cannot read a store's names, so how well they follow the order is for a person.
