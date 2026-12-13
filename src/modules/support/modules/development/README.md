---
description: Tooling only a developer uses while building the app, not while it runs for people or in tests. It groups the nested modules that serve development.
level: tooling
depends_on: []
---

# Development

The group of development-only support modules: [typegen](modules/typegen/README.md), which writes the frontend's route
functions and types, and [fake data](modules/fake_data/README.md), which the dev seed draws on. They know no domain. Each is a module on its own, with its own README, level and dependencies.
