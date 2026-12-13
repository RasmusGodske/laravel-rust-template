---
description: "Workaround for a framework gap: registers the generator that writes the frontend's route functions and TypeScript types, and keeps what it writes in each module's own folder. It can go when the generator splits per module itself (docs/framework-gaps.md)."
level: tooling
depends_on:
  - crate: laravel_rust_wayfinder
    reason: The generator that scans the routes and the types that derive `TS`.
---

# Typegen

Every type and enum the frontend gets from the backend is generated from the Rust definition, never written twice.
`npm run types:generate` runs the generator and `harness/typegen/split.mjs` files each output under the module that owns it.
