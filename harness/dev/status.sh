#!/usr/bin/env bash
# Says what is running.
source "$(dirname "$0")/lib.sh"
show() { if "${@:2}"; then echo "up    $1"; else echo "down  $1"; fi; }
show "postgres :$PG_PORT" port_open "$PG_PORT"
show "server   :$APP_PORT" port_open "$APP_PORT"
if [[ -f "$ROOT/public/hot" ]]; then show "vite     :$VITE_PORT" port_open "$VITE_PORT"; else echo "built    public/build (no Vite: see npm run dev:built)"; fi
show "queue    worker" pid_alive queue
show "scheduler" pid_alive scheduler
