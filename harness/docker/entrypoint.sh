#!/usr/bin/env sh
# Migrate, then serve: a new version never takes traffic before its migrations have run.
set -eu
# The queue worker and the scheduler run beside the server, in this one container, each started again if it ever stops. To scale the queue, run
# the worker alone in more containers with `./server queue:work`.
./server migrate --force
(while true; do ./server queue:work || true; sleep 2; done) &
(while true; do ./server schedule:work || true; sleep 2; done) &
exec ./server
