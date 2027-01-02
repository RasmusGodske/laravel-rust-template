---
title: Deep modules
description: Small public surface over private internals, and a README that tells the truth.
triggers: ["src/modules/**", "resources/js/**/modules/**"]
---

# Deep modules

The layout, privacy and dependency rules are checks. This lens is for whether the *shape* is right.

## Points

1. A new module (or a new public item) earns its surface: other modules need exactly what `mod.rs` publishes, and nothing is published only for one caller's convenience. A type that a public service returns (or takes) is published by necessity: the `module-shape` check requires a plain `pub` type that a public service returns to be named in `public/`, so it is not "published with no caller".
2. A module's README says what the module is for in a way a newcomer could use, and its `depends_on` reasons are true.
3. One concept lives in one module: new code does not copy a rule that another module already owns, and does not decide something that belongs to another module's service.
4. A new dependency between modules points the way the concepts point (the specific depends on the general), and is not there to share a helper.
5. Names of folders and types say what they hold; nothing is a catch-all that will collect unrelated code.
6. A frontend module mirrors its backend module: pure pages and components live with their module, and the connected twin only connects.
