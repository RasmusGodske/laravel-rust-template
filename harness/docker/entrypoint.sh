#!/usr/bin/env sh
# Migrate, then serve: a new version never takes traffic before its migrations have run.
set -eu
./server migrate --force
exec ./server
