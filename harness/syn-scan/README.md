---
description: The Rust parser the structural checks read code through; builds itself on first use.
---

# syn-scan

Reads Rust files with a real parser (`syn`) and prints, as JSON, the facts the structural checks ask of them: functions,
calls (with what they were called on), paths, `use`s, types with derives and fields, impls, attributes, visibilities,
string literals and top-level items, each with its line. Comments and strings never show up as code.

It is a project of its own: the app does not depend on it. `harness/lib/rust-facts.mjs` builds it the first time a check runs
(`cargo build --release --locked`) and rebuilds it when its source is newer. Input on stdin: `{"files":[{"path","text"}]}`.
