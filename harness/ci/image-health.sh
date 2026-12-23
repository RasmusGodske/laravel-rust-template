#!/usr/bin/env bash
# Builds the image, starts it against a fresh Postgres, waits for /health to answer and for the queue worker and the scheduler to run beside the server.
# Used by CI; runs the same anywhere with Docker.
set -euo pipefail
cd "$(dirname "$0")/../.."
IMAGE="${IMAGE:-app-image-check}"
NETWORK="image-check-$$"
docker build -t "$IMAGE" .
docker network create "$NETWORK" >/dev/null
cleanup() { docker rm -f "$IMAGE-db" "$IMAGE-app" >/dev/null 2>&1 || true; docker network rm "$NETWORK" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker run -d --name "$IMAGE-db" --network "$NETWORK" -e POSTGRES_PASSWORD=pw -e POSTGRES_DB=app postgres:16-alpine@sha256:38fc304aa5b136f221507ef048367b45c83eb46f171b72bb944de128966a79d6 >/dev/null
for _ in $(seq 1 30); do docker exec "$IMAGE-db" pg_isready -U postgres >/dev/null 2>&1 && break; sleep 1; done
KEY="base64:$(head -c 32 /dev/urandom | base64)"
docker run -d --name "$IMAGE-app" --network "$NETWORK" -p 18080:8000 \
    -e DATABASE_URL="postgres://postgres:pw@$IMAGE-db:5432/app" -e DB_CONNECTION=postgres -e APP_KEY="$KEY" -e APP_URL=http://localhost:18080 \
    "$IMAGE" >/dev/null
for _ in $(seq 1 60); do
    if curl -fsS http://127.0.0.1:18080/health >/dev/null 2>&1; then
        echo "/health answers"
        # The entrypoint runs the queue worker and the scheduler beside the server: a queued or a scheduled job would otherwise wait for ever, with nothing red.
        for _ in $(seq 1 30); do
            processes="$(docker top "$IMAGE-app" 2>/dev/null || true)"
            if grep -q 'queue:work' <<<"$processes" && grep -q 'schedule:work' <<<"$processes"; then echo "the queue worker and the scheduler run"; exit 0; fi
            sleep 1
        done
        docker top "$IMAGE-app" >&2 || true
        echo "the queue worker and the scheduler do not run beside the server" >&2
        exit 1
    fi
    sleep 1
done
docker logs "$IMAGE-app" >&2 || true
echo "/health did not answer" >&2
exit 1
