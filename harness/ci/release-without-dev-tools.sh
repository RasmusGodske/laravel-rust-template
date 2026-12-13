#!/usr/bin/env bash
# Builds the release binary the way the image does (no `dev-tools` feature) and fails if the test helpers or type generation
# are in it. Read from the symbols, so it builds here, not in the image (whose binary is stripped).
set -euo pipefail
cd "$(dirname "$0")/../.."
cargo build --release --locked --no-default-features
nm target/release/app-template | node harness/ci/no-dev-tools-in-binary.mjs
