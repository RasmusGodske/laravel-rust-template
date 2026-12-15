#!/usr/bin/env bash
# The outside check: asks the production app's /health (it touches the database) and, when it fails three times in a row, opens an
# issue (or adds to the open one) and fails the run. When it answers again the issue is closed. Does nothing until PRODUCTION_URL is set.
set -uo pipefail

if [ -z "${PRODUCTION_URL:-}" ]; then
    echo "uptime: PRODUCTION_URL is not set (repository variable), so nothing is checked. Set it to the production address to turn the outside check on."
    exit 0
fi

url="${PRODUCTION_URL%/}/health"
title="The app is down: ${url}"
for attempt in 1 2 3; do
    if curl --fail --silent --show-error --max-time 20 "$url" >/dev/null; then
        echo "uptime: ${url} answers."
        open=$(gh issue list --state open --search "\"${title}\" in:title" --json number --jq '.[0].number' 2>/dev/null || true)
        if [ -n "$open" ]; then gh issue close "$open" --comment "It answers again ($(date -u +%FT%TZ))." >/dev/null || true; fi
        exit 0
    fi
    echo "uptime: attempt ${attempt} failed."
    [ "$attempt" -lt 3 ] && sleep 20
done

echo "uptime: ${url} did not answer three times in a row."
open=$(gh issue list --state open --search "\"${title}\" in:title" --json number --jq '.[0].number' 2>/dev/null || true)
if [ -n "$open" ]; then
    gh issue comment "$open" --body "Still down at $(date -u +%FT%TZ)." >/dev/null || true
else
    gh issue create --title "$title" --body "The outside check could not reach \`${url}\` three times in a row at $(date -u +%FT%TZ). Who acts and where alerts go: docs/errors.md." >/dev/null || true
fi
exit 1
