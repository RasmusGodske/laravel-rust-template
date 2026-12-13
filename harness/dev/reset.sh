#!/usr/bin/env bash
# Empties the dev database and fills it again with the seed: the same fresh, believable data every time.
# Needs `npm run dev:start` to have set up Postgres. The running app keeps working; reload the page.
source "$(dirname "$0")/lib.sh"
cd "$ROOT"
cargo run --quiet -- migrate:fresh --force >/dev/null
cargo run --quiet -- db:seed 2>&1 | tail -1
