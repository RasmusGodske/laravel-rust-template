#!/usr/bin/env bash
# `npm run dev:built`: serve the built frontend in place of Vite, so the app opens from any machine at its own address (a workspace's address, behind a
# proxy that ends https) with no second port, and from `http://localhost:8000` too. The data, the server, the queue and the scheduler stay as they are.
# A change to a Vue page then needs `npm run dev:built` again (no hot reload); `npm run dev:start` without DEV_BUILT brings Vite back.
# The proxy's scheme and host are believed only from `TRUSTED_PROXIES`, which this sets to `*` in `.env` when it is not set: right for a dev machine
# whose only way in is the proxy, wrong anywhere a client can reach the server directly and lie.
#   npm run dev:built -- --app-url https://8000--workspace.example.test
# also sets `APP_URL` in `.env` (cookies, links and the passkey origin follow it).
source "$(dirname "$0")/lib.sh"
cd "$ROOT"
while [[ $# -gt 0 ]]; do
    case "$1" in
        --app-url) APP_URL_GIVEN="$2"; shift 2 ;;
        --no-restart) shift ;;
        *) echo "unknown option $1 (--app-url)" >&2; exit 2 ;;
    esac
done
[[ -z "${APP_URL_GIVEN:-}" ]] || set_env APP_URL "${APP_URL_GIVEN%/}"
if pid_alive vite; then
    kill -- "-$(cat "$RUN_DIR/vite.pid")" 2>/dev/null || kill "$(cat "$RUN_DIR/vite.pid")" 2>/dev/null || true
    rm -f "$RUN_DIR/vite.pid"
    sleep 1
fi
rm -f public/hot
npm run build >/dev/null
if ! grep -q '^TRUSTED_PROXIES=' .env 2>/dev/null; then
    echo 'TRUSTED_PROXIES=*' >>.env
    echo "→ TRUSTED_PROXIES=* added to .env (the server restarts by itself)"
fi
echo "→ built frontend in public/build; the server answers with its own address (no Vite, no hot reload)"
