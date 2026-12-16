#!/usr/bin/env bash
# Writes the TypeScript the Rust types and routes describe, into the module each piece belongs to.
# With --check it writes nothing and fails when what is committed is out of date.
set -euo pipefail
cd "$(dirname "$0")/../.."
# Generating types boots the app, which refuses to start without a key: any throwaway key will do, nothing is stored.
export APP_KEY="${APP_KEY:-base64:eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHg=}"
staging=target/wayfinder
rm -rf "$staging" && mkdir -p "$staging"
# The framework wants a `pages` folder beside its output, with a file per page named after its component
# (`identity/user/Profile.vue`). Ours is the connected-components tree, where nested modules sit under `modules/`:
# link each page here, under its component name, in the staging folder only.
modules=resources/js/connected-components/modules
(cd "$modules" && find . -name '*.vue' -not -path '*/components/*' | sed 's|^\./||') | while read -r page; do
    name=$(echo "$page" | sed 's|/modules/|/|g')
    mkdir -p "$staging/pages/$(dirname "$name")"
    ln -s "$PWD/$modules/$page" "$staging/pages/$name"
done
cargo run --quiet -- wayfinder:generate --path "$staging" >/dev/null
node harness/typegen/split.mjs --staging "$staging" "$@"
# The translation files of the modules, as the same kind of generated TypeScript.
node harness/translations/generate.mjs "$@"
