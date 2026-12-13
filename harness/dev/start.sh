#!/usr/bin/env bash
# Starts everything the app needs and prints the URL and the dev login: `.env`, dependencies,
# Postgres, migrations, dev data, the server (rebuilds on a Rust change), the queue worker and Vite
# (hot reload on a Vue change). Safe to run again.
source "$(dirname "$0")/lib.sh"
cd "$ROOT"

echo "→ .env"
if [[ ! -f .env ]]; then
    cp .env.example .env
    cargo run --quiet -- key:generate >/dev/null 2>&1 || true
    grep -q '^APP_KEY=.\+' .env || echo "APP_KEY missing: run key:generate" >&2
fi

echo "→ dependencies"
[[ -d node_modules && node_modules -nt package-lock.json ]] || npm ci --no-audit --no-fund >/dev/null

echo "→ postgres"
PG_CTL="$(pg_bin pg_ctl)"; INITDB="$(pg_bin initdb)"; PSQL="$(pg_bin psql)"
if [[ ! -d "$PG_DATA/base" ]]; then
    mkdir -p "$PG_DATA"
    "$INITDB" -D "$PG_DATA" -U app --auth=trust >/dev/null
fi
if ! port_open "$PG_PORT"; then
    "$PG_CTL" -D "$PG_DATA" -o "-p $PG_PORT -k /tmp -c listen_addresses=127.0.0.1" -l "$LOG_DIR/postgres.log" -w start >/dev/null
fi
"$PSQL" -h 127.0.0.1 -p "$PG_PORT" -U app -d postgres -tc "select 1 from pg_database where datname='app'" | grep -q 1 \
    || "$PSQL" -h 127.0.0.1 -p "$PG_PORT" -U app -d postgres -qc "create database app"

echo "→ build, migrate, seed"
cargo build --quiet
cargo run --quiet -- migrate --force >/dev/null
cargo run --quiet -- db:seed >"$LOG_DIR/seed.log" 2>&1 || { cat "$LOG_DIR/seed.log" >&2; exit 1; }
LOGIN="$(grep -E "^(Dev login|Dev data is already)" "$LOG_DIR/seed.log" | tail -1)"

echo "→ server, queue worker, vite"
start_process server npx nodemon --watch src --watch database/migrations --watch Cargo.toml --watch Cargo.lock --watch .env \
    --ext rs,toml,lock,env,html --delay 300ms --signal SIGTERM --exec "cargo run --quiet"
start_process vite npx vite --host 0.0.0.0 --port "$VITE_PORT" --strictPort
wait_for_port "$APP_PORT" "the server"
wait_for_port "$VITE_PORT" "vite"

echo
echo "App:    http://localhost:$APP_PORT"
echo "Login:  ${LOGIN#Dev login: }"
echo "Logs:   $LOG_DIR     Stop: npm run dev:stop     Status: npm run dev:status"
