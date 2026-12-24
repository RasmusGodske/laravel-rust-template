---
status: checked
check: version-from-pipeline
version: 1.0.1
---

The release workflow computes the version (`harness/release/version.mjs`) and passes it as a build argument that `build.rs` compiles in; the `version-from-pipeline` check fails when any link of that chain is missing. A build outside the pipeline says `0.0.0-dev`, which no release can have. Cargo.toml's own `version` is not used.
