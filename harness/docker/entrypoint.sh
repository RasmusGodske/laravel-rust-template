#!/usr/bin/env sh
# Migrate, then serve: a new version never takes traffic before its migrations have run.
set -eu
# The queue worker and the scheduler run beside the server, in this one container, each started again if it ever stops. To scale the queue, run
# the worker alone in more containers with `./server queue:work`.
# A new database may not accept connections yet (it starts at the same time as the app): wait for it, a limited number of times, and say so, rather than
# exit and be restarted by whatever supervises the container (which shows up as a restart loop and as alerts for a new service).
tries=0
until ./server migrate --force; do
    tries=$((tries + 1))
    if [ "$tries" -ge "${MIGRATE_TRIES:-30}" ]; then
        echo "the migration did not succeed in $tries tries: is the database reachable? giving up" >&2
        exit 1
    fi
    echo "the migration did not succeed (database not ready?), waiting: try $tries of ${MIGRATE_TRIES:-30}" >&2
    sleep "${MIGRATE_RETRY_SECONDS:-2}"
done
(while true; do ./server queue:work || true; sleep 2; done) &
(while true; do ./server schedule:work || true; sleep 2; done) &
exec ./server
