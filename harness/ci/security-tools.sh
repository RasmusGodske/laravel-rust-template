#!/usr/bin/env bash
# Install one scanner at a pinned version, check its download against a pinned checksum, and run it.
# One place for the versions, so CI and the scheduled scan run the same tools the same way.
#   bash harness/ci/security-tools.sh gitleaks | cargo-deny | osv-scanner
# A new version is taken in by hand with its new checksum, in one pull request: Renovate cannot compute the checksum.
set -euo pipefail

GITLEAKS_VERSION=8.30.1
GITLEAKS_SHA256=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb
CARGO_DENY_VERSION=0.22.3
CARGO_DENY_SHA256=f035cdae94653ba549241b4ef9e442b35649e9f7f5c1ee462381571763a9ff8c
OSV_SCANNER_VERSION=2.7.1
OSV_SCANNER_SHA256=fb7dab19a8bd9bbe5c3189f09d4b7ee1820c9553a23bac202648a56efd2f6ee8

bin="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/security-tools"
mkdir -p "$bin"

fetch() { # url sha256 file
    curl -fsSL "$1" -o "$3"
    echo "$2  $3" | sha256sum --check --status || { echo "checksum of $1 does not match the pinned one" >&2; exit 1; }
}

case "${1:-}" in
gitleaks)
    fetch "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/gitleaks_${GITLEAKS_VERSION}_linux_x64.tar.gz" "$GITLEAKS_SHA256" "$bin/gitleaks.tgz"
    tar -xz -C "$bin" -f "$bin/gitleaks.tgz" gitleaks
    "$bin/gitleaks" git --no-banner --redact --verbose .
    ;;
cargo-deny)
    dir="cargo-deny-${CARGO_DENY_VERSION}-x86_64-unknown-linux-musl"
    fetch "https://github.com/EmbarkStudios/cargo-deny/releases/download/${CARGO_DENY_VERSION}/${dir}.tar.gz" "$CARGO_DENY_SHA256" "$bin/cargo-deny.tgz"
    tar -xz --strip-components=1 -C "$bin" -f "$bin/cargo-deny.tgz" "$dir/cargo-deny"
    "$bin/cargo-deny" check
    "$bin/cargo-deny" --manifest-path harness/syn-scan/Cargo.toml check
    ;;
osv-scanner)
    fetch "https://github.com/google/osv-scanner/releases/download/v${OSV_SCANNER_VERSION}/osv-scanner_linux_amd64" "$OSV_SCANNER_SHA256" "$bin/osv-scanner"
    chmod +x "$bin/osv-scanner"
    # The lock files are the real dependency list; osv-scanner.toml holds the accepted findings, each with a reason and an end date. This is the one policy for the
    # Rust crates and the npm packages alike (there is no separate `npm audit`, which has no ignore list). The scanner fails on every finding, an "unmaintained" notice
    # included: its output is read by `osv-findings.mjs`, which tells a notice and stops on the rest.
    out="$bin/osv-output.json"
    status=0
    "$bin/osv-scanner" scan source --config osv-scanner.toml -L Cargo.lock -L harness/syn-scan/Cargo.lock -L package-lock.json --format json >"$out" || status=$?
    case "$status" in
        0 | 1) node harness/ci/osv-findings.mjs "$out" ;;
        *) echo "osv-scanner failed (exit $status) without a result" >&2; exit "$status" ;;
    esac
    ;;
*)
    echo "usage: security-tools.sh gitleaks | cargo-deny | osv-scanner" >&2
    exit 2
    ;;
esac
