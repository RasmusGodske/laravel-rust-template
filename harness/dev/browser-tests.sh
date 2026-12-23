#!/usr/bin/env bash
# `npm run test:browser`: the browser tests against a server and a database of their own, so a test run never fills the instance a person looks at
# (what a test makes goes with its database). Starts Postgres if it is not running; needs nothing else running. Vite is not used: the frontend is built.
# Anything after `--` goes to Playwright: `npm run test:browser -- tests/browser/some-flow.spec.ts`.
source "$(dirname "$0")/lib.sh"
cd "$ROOT"
PORT="${BROWSER_TEST_PORT:-8001}"
DB="app_browser"
PSQL="$(pg_bin psql)"
start_postgres
[[ -f .env ]] || { echo "no .env: run npm run dev:start once" >&2; exit 1; }

"$PSQL" -h 127.0.0.1 -p "$PG_PORT" -U app -d postgres -qc "drop database if exists $DB with (force)" -c "create database $DB"
export DATABASE_URL="postgres://app@127.0.0.1:$PG_PORT/$DB" SERVER_PORT="$PORT" APP_URL="http://localhost:$PORT" AUTH_SIGN_UP=both
[[ -f public/build/manifest.json || -f public/build/.vite/manifest.json ]] || npm run build >/dev/null
rm -f public/hot
cargo run --quiet -- migrate --force >/dev/null
cargo run --quiet -- db:seed >"$LOG_DIR/browser-seed.log" 2>&1 || { cat "$LOG_DIR/browser-seed.log" >&2; exit 1; }

PIDS=()
cleanup() {
    for pid in "${PIDS[@]}"; do kill -- "-$pid" 2>/dev/null || kill "$pid" 2>/dev/null || true; done
    "$PSQL" -h 127.0.0.1 -p "$PG_PORT" -U app -d postgres -qc "drop database if exists $DB with (force)" >/dev/null 2>&1 || true
}
trap cleanup EXIT
setsid cargo run --quiet >"$LOG_DIR/browser-server.log" 2>&1 & PIDS+=($!)
setsid cargo run --quiet -- queue:work >"$LOG_DIR/browser-queue.log" 2>&1 & PIDS+=($!)
wait_for_port "$PORT" "the test server"
APP_URL="http://localhost:$PORT" npx playwright test -c tests/browser/playwright.config.ts "$@"
