#!/usr/bin/env bash
# Shared by dev:start, dev:stop and dev:status.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
RUN_DIR="$ROOT/target/dev"
LOG_DIR="$ROOT/storage/logs/dev"
PG_DATA="${APP_PG_DATA:-$HOME/.local/share/app-template-postgres}"
PG_PORT="${APP_PG_PORT:-5433}"
APP_PORT="${APP_PORT:-8000}"
VITE_PORT="${VITE_PORT:-5173}"

mkdir -p "$RUN_DIR" "$LOG_DIR"

pg_bin() {
    local name="$1"
    if command -v "$name" >/dev/null 2>&1; then command -v "$name"; return; fi
    ls /usr/lib/postgresql/*/bin/"$name" 2>/dev/null | sort -V | tail -1
}

pid_alive() {
    local file="$RUN_DIR/$1.pid"
    [[ -f "$file" ]] && kill -0 "$(cat "$file")" 2>/dev/null
}

port_open() {
    (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null
}

wait_for_port() {
    local port="$1" name="$2" tries=${3:-300}
    for _ in $(seq 1 "$tries"); do
        if port_open "$port"; then return 0; fi
        sleep 1
    done
    echo "$name did not open port $port; see $LOG_DIR" >&2
    return 1
}

# A setting of `.env`, empty when it is not there.
env_value() { grep -E "^$1=" "$ROOT/.env" 2>/dev/null | tail -1 | cut -d= -f2-; }

# Sets a setting of `.env`: replaces its line, or adds one.
set_env() {
    if grep -qE "^$1=" "$ROOT/.env"; then
        sed -i "s|^$1=.*|$1=$2|" "$ROOT/.env"
    else
        echo "$1=$2" >>"$ROOT/.env"
    fi
}

# The app needs a key. Checked on every start, not only when `.env` is made: a first run that stopped half way leaves an `.env` with an empty key, and
# the server then stops later with a message that has nothing to do with it.
ensure_app_key() {
    grep -q '^APP_KEY=.\+' "$ROOT/.env" && return 0
    (cd "$ROOT" && cargo run --quiet -- key:generate >/dev/null) || { echo "key:generate failed: the app has no usable key (run: cargo run -- key:generate)" >&2; return 1; }
    grep -q '^APP_KEY=.\+' "$ROOT/.env" || { echo "APP_KEY is still empty after key:generate" >&2; return 1; }
}

start_process() {
    local name="$1"; shift
    if pid_alive "$name"; then return; fi
    # The process leads its own session, so stopping it stops everything it started.
    cd "$ROOT"
    setsid -f bash -c 'echo $$ >"$0"; exec "$@"' "$RUN_DIR/$name.pid" "$@" </dev/null >"$LOG_DIR/$name.log" 2>&1
    for _ in 1 2 3 4 5 6 7 8 9 10; do [[ -s "$RUN_DIR/$name.pid" ]] && break; sleep 0.2; done
}

# Postgres in a cluster of its own in the home folder, started if it is not running, with the database `app` made. Safe to run again.
start_postgres() {
    local pg_ctl initdb psql
    pg_ctl="$(pg_bin pg_ctl)"; initdb="$(pg_bin initdb)"; psql="$(pg_bin psql)"
    mkdir -p "$LOG_DIR"
    if [[ ! -d "$PG_DATA/base" ]]; then
        mkdir -p "$PG_DATA"
        "$initdb" -D "$PG_DATA" -U app --auth=trust >/dev/null
    fi
    if ! port_open "$PG_PORT"; then
        "$pg_ctl" -D "$PG_DATA" -o "-p $PG_PORT -k /tmp -c listen_addresses=127.0.0.1" -l "$LOG_DIR/postgres.log" -w start >/dev/null
    fi
    "$psql" -h 127.0.0.1 -p "$PG_PORT" -U app -d postgres -tc "select 1 from pg_database where datname='app'" | grep -q 1 \
        || "$psql" -h 127.0.0.1 -p "$PG_PORT" -U app -d postgres -qc "create database app"
}
