#!/usr/bin/env bash
# harness:update — brings `harness/` to a tagged template release, on a new branch, touching nothing outside it.
#
#   TEMPLATE_REMOTE=<where the template lives> npm run harness:update            the newest release
#   TEMPLATE_REMOTE=<where the template lives> npm run harness:update -- v0.3.0  a given release
#
# The template's address is read from the environment and never written into the project.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
: "${TEMPLATE_REMOTE:?Set TEMPLATE_REMOTE to the address of the template (a git URL or a path)}"
git diff --quiet && git diff --cached --quiet || { echo "Commit or stash your changes first." >&2; exit 1; }

tag="${1:-}"
if [[ -z "$tag" ]]; then
    tag="$(git ls-remote --tags --refs --sort=-v:refname "$TEMPLATE_REMOTE" 'v*' | head -1 | sed 's#.*refs/tags/##')"
    [[ -n "$tag" ]] || { echo "The template has no release tag (v*)." >&2; exit 1; }
fi
current="$(cat harness/VERSION 2>/dev/null || echo none)"
[[ "$current" != "$tag" ]] || { echo "harness/ is already at $tag."; exit 0; }

git fetch --quiet --depth=1 "$TEMPLATE_REMOTE" "refs/tags/$tag:refs/tags/template-release-$tag"
branch="harness-update-$tag"
git switch --quiet -c "$branch"
rm -rf harness
git checkout "refs/tags/template-release-$tag" -- harness
echo "$tag" > harness/VERSION
git add -A harness
git commit --quiet -m "Update the harness from $current to $tag"

outside="$(git diff --name-only HEAD~1 HEAD | grep -v '^harness/' || true)"
if [[ -n "$outside" ]]; then
    echo "The update touched files outside harness/:" >&2
    echo "$outside" >&2
    exit 1
fi
echo "harness/ is at $tag on branch $branch. Review it, then open a pull request."
