#!/usr/bin/env bash
# One command runs every check. CI runs this same command.
#
#   npm run qa            every step, then a summary; fails if any step failed
#   npm run qa -- fast    skip the slow steps (Rust tests, Vitest) while iterating
#
# A failing step prints its own output, which names the rule, links its doc and says how to fix it.
set -uo pipefail
cd "$(dirname "$0")/.."

# Without the Rust toolchain every Rust step fails in no time and looks like a broken change: say so once and stop.
if ! command -v cargo >/dev/null 2>&1; then
    echo "qa: no \`cargo\` here, so the Rust steps cannot run. Run \`npm run qa\` in the devcontainer (it has the toolchain), or install Rust." >&2
    exit 2
fi

MODE="${1:-full}"
LOG_DIR="target/qa"
mkdir -p "$LOG_DIR"
declare -a NAMES RESULTS TIMES

step() {
    local name="$1"; shift
    local log="$LOG_DIR/$(echo "$name" | tr ' /' '__').log"
    local started=$SECONDS
    printf '→ %s\n' "$name"
    if "$@" >"$log" 2>&1; then
        RESULTS+=("ok")
    else
        RESULTS+=("FAILED")
        cat "$log"
    fi
    NAMES+=("$name")
    TIMES+=("$((SECONDS - started))s")
}

step "rust format"            cargo fmt --check
step "rust lint (clippy)"     cargo clippy --all-targets -- -D warnings
step "rust lint, release features" cargo clippy --no-default-features -- -D warnings
step "check parser (syn-scan)" bash -c 'cd harness/syn-scan && cargo fmt --check && cargo clippy --release -- -D warnings'
if [[ "$MODE" != "fast" ]]; then
    if command -v cargo-nextest >/dev/null 2>&1; then
        step "rust tests"     cargo nextest run --no-fail-fast
        step "rust doc tests" cargo test --doc
    else
        step "rust tests"     cargo test
    fi
fi
step "structural checks"      node harness/checks/run.mjs
step "design principle coverage" npx design-principles coverage --strict
step "check tests"            node --test 'harness/**/*.test.mjs'
step "generated types"        bash harness/typegen/generate.sh --check
step "eslint"                 npx eslint resources harness tests --max-warnings 0
step "prettier"               npx prettier --check resources harness tests
step "type check"             npx vue-tsc --noEmit
step "browser tests type check" npx tsc --noEmit -p tests/browser/tsconfig.json
if [[ "$MODE" != "fast" ]]; then
    step "component tests"    npx vitest run
fi
# CI has a job of its own that clicks through the built image; here, on a machine, the same tests run against a server of their own, so a green
# `qa` is a green CI.
if [[ "$MODE" != "fast" && -z "${CI:-}" ]]; then
    step "browser tests"      npm run test:browser
fi

echo
echo "── qa summary ──"
failed=0
for i in "${!NAMES[@]}"; do
    printf '%-8s %-24s %s\n' "${RESULTS[$i]}" "${NAMES[$i]}" "${TIMES[$i]}"
    [[ "${RESULTS[$i]}" == "ok" ]] || failed=1
done
exit "$failed"
