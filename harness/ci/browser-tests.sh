#!/usr/bin/env bash
# Builds the image, starts it against a fresh Postgres, seeds the dev data and runs the browser tests against it:
# the built app, the way it ships. Used by CI; runs the same anywhere with Docker and Playwright's Chromium.
set -euo pipefail
cd "$(dirname "$0")/../.."
IMAGE="${IMAGE:-app-browser-check}"
NETWORK="browser-check-$$"
PORT="${PORT:-18081}"
# Built with the dev seed (`DEV_TOOLS`), which the shipped image leaves out: the tests need data to sign in with.
docker build --build-arg DEV_TOOLS=true -t "$IMAGE" .
docker network create "$NETWORK" >/dev/null
cleanup() { docker rm -f "$IMAGE-db" "$IMAGE-app" >/dev/null 2>&1 || true; docker network rm "$NETWORK" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker run -d --name "$IMAGE-db" --network "$NETWORK" -e POSTGRES_PASSWORD=pw -e POSTGRES_DB=app postgres:16-alpine@sha256:38fc304aa5b136f221507ef048367b45c83eb46f171b72bb944de128966a79d6 >/dev/null
# The image starts a temporary server to initialise, listening on its socket only: wait for the final one, on TCP.
for _ in $(seq 1 30); do docker exec "$IMAGE-db" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1 && break; sleep 1; done
KEY="base64:$(head -c 32 /dev/urandom | base64)"
docker run -d --name "$IMAGE-app" --network "$NETWORK" -p "$PORT:8000" \
    -e DATABASE_URL="postgres://postgres:pw@$IMAGE-db:5432/app" -e DB_CONNECTION=postgres -e APP_KEY="$KEY" -e APP_URL="http://localhost:$PORT" -e AUTH_SIGN_UP=both \
    "$IMAGE" >/dev/null
for _ in $(seq 1 60); do curl -fsS "http://127.0.0.1:$PORT/health" >/dev/null 2>&1 && break; sleep 1; done
curl -fsS "http://127.0.0.1:$PORT/health" >/dev/null || { docker logs "$IMAGE-app" >&2; echo "the app did not answer" >&2; exit 1; }
docker exec "$IMAGE-app" ./server db:seed --force
APP_URL="http://localhost:$PORT" CI=1 npx playwright test -c tests/browser/playwright.config.ts
