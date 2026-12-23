#!/usr/bin/env bash
# Stops what dev:start started.
source "$(dirname "$0")/lib.sh"
for name in vite scheduler queue server; do
    if pid_alive "$name"; then
        kill -- "-$(cat "$RUN_DIR/$name.pid")" 2>/dev/null || kill "$(cat "$RUN_DIR/$name.pid")" 2>/dev/null || true
        echo "stopped $name"
    fi
    rm -f "$RUN_DIR/$name.pid"
done
PG_CTL="$(pg_bin pg_ctl)"
if [[ -d "$PG_DATA/base" ]] && port_open "$PG_PORT"; then "$PG_CTL" -D "$PG_DATA" -m fast stop >/dev/null && echo "stopped postgres"; fi
