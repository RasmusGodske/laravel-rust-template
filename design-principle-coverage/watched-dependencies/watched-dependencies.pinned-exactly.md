---
status: checked
check: pinned-dependencies
version: 1.0.0
---

Images in the Dockerfiles, the CI service containers and the scripts are pinned by digest, workflow steps by commit, and npm packages by one exact version; the `pinned-dependencies` check fails the build on a name that can move. Rust crates are pinned by `Cargo.lock` (committed, built with `--locked`); the ranges in `Cargo.toml` are floors. The check does not cover the `ubuntu-latest` runner image, which a workflow cannot pin, nor system packages.
