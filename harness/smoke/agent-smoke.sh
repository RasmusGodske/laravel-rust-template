#!/usr/bin/env bash
# The agent smoke test: builds the dev container from a fresh clone, runs `dev:start`, and starts a headless coding agent
# with a small task ("add a colour field to Car", see task.txt). It passes when the agent finishes with `qa` green and a
# screenshot of the changed page, having installed nothing. It runs on demand, not on every pull request, because of the cost.
#
#   npm run smoke:agent                      the headless `claude`, with credentials from your environment
#   AGENT_COMMAND='...' npm run smoke:agent  another agent: it gets the task on stdin, runs in the container's /workspace
#
# Environment: SMOKE_SOURCE (repository to clone, default this one), SMOKE_REF (branch, default the current one),
# CLAUDE_CODE_OAUTH_TOKEN, and ANTHROPIC_BASE_URL if you use a proxy; they are passed to the
# container as variables and written nowhere. SMOKE_EXPECT is a pattern the agent's diff must contain (default "colour").
set -euo pipefail
ROOT="$(git -C "$(dirname "$0")/../.." rev-parse --show-toplevel)"
SOURCE="${SMOKE_SOURCE:-$ROOT}"
REF="${SMOKE_REF:-$(git -C "$ROOT" rev-parse --abbrev-ref HEAD)}"
EXPECT="${SMOKE_EXPECT-colour}"
NAME="smoke-$$"
IMAGE="app-smoke-dev"
WORK="$(mktemp -d)"
DEFAULT_AGENT='claude -p --permission-mode bypassPermissions --output-format stream-json --verbose'
AGENT_COMMAND="${AGENT_COMMAND:-$DEFAULT_AGENT}"

step() { printf '\n== %s\n' "$*"; }
fail() { echo "SMOKE FAILED: $*" >&2; exit 1; }
cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; sudo rm -rf "$WORK" 2>/dev/null || rm -rf "$WORK"; }
trap cleanup EXIT
exec_in() { docker exec -i -w /workspace "$@"; }

step "fresh clone of $REF"
git clone --quiet --branch "$REF" "$SOURCE" "$WORK/app"
sudo chown -R 1000:1000 "$WORK/app"

step "build the dev container from the clone"
docker build --quiet -t "$IMAGE" -f "$WORK/app/.devcontainer/Dockerfile" "$WORK/app" >/dev/null

step "start it and run dev:start"
docker run -d --name "$NAME" --network host -v "$WORK/app:/workspace" -w /workspace \
    -e CLAUDE_CODE_OAUTH_TOKEN -e ANTHROPIC_BASE_URL "$IMAGE" sleep infinity >/dev/null
exec_in "$NAME" zsh -lc 'npm run dev:start' | tee "$WORK/dev-start.out"
grep -q "Login:" "$WORK/dev-start.out" || fail "dev:start did not print the login"
exec_in "$NAME" zsh -lc 'git config user.name Smoke && git config user.email smoke@example.com && git add -A && git commit -qm baseline --allow-empty'

step "the agent works"
exec_in "$NAME" zsh -lc "$AGENT_COMMAND" <"$ROOT/harness/smoke/task.txt" | tee "$WORK/agent.log" || fail "the agent exited with an error"

step "checks"
exec_in "$NAME" zsh -lc 'npm run qa' >"$WORK/qa.log" 2>&1 || { tail -40 "$WORK/qa.log"; fail "qa does not pass after the agent's change"; }
echo "qa passes"
[[ -n "$(exec_in "$NAME" zsh -lc 'ls storage/smoke/*.png 2>/dev/null')" ]] || fail "no screenshot in storage/smoke/"
echo "a screenshot was saved"
if [[ -n "$EXPECT" ]]; then
    exec_in "$NAME" zsh -lc 'git add -A -N . && git diff HEAD' | grep -qi "$EXPECT" || fail "the agent's diff never mentions '$EXPECT'"
    echo "the change is there ($EXPECT)"
fi
CHANGED="$(exec_in "$NAME" zsh -lc 'git diff --name-only HEAD -- package.json package-lock.json Cargo.toml Cargo.lock')"
[[ -z "$CHANGED" ]] || fail "the agent changed the dependencies ($CHANGED): it installed something"
if grep -Eiq '"(command|input)"[^}]*(apt(-get)? install|npm (i|install|add)\b|cargo (install|add)\b|pip install|curl [^"]*\| *(ba)?sh)' "$WORK/agent.log"; then
    fail "the agent ran an install command (see the log)"
fi
echo "nothing was installed"
step "SMOKE PASSED"
