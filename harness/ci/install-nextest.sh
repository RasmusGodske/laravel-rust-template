#!/usr/bin/env bash
# Install cargo-nextest at a pinned version, check its download against a pinned checksum, and put it on the PATH of the job.
#   bash harness/ci/install-nextest.sh
# A new version is taken in by hand with its new checksum, in one pull request: Renovate cannot compute the checksum.
set -euo pipefail

NEXTEST_VERSION=0.9.155
NEXTEST_SHA256=57a03a92e0777006803c182d1008645f63970ee1a6ccba205f06ae9971d3ded3

dir="${CARGO_HOME:-$HOME/.cargo}/bin"
tmp="$(mktemp -d)"
curl -fsSL "https://github.com/nextest-rs/nextest/releases/download/cargo-nextest-${NEXTEST_VERSION}/cargo-nextest-${NEXTEST_VERSION}-x86_64-unknown-linux-gnu.tar.gz" -o "$tmp/nextest.tgz"
echo "$NEXTEST_SHA256  $tmp/nextest.tgz" | sha256sum --check --status || { echo "checksum of cargo-nextest ${NEXTEST_VERSION} does not match the pinned one" >&2; exit 1; }
mkdir -p "$dir"
tar -xzf "$tmp/nextest.tgz" -C "$dir"
rm -rf "$tmp"
