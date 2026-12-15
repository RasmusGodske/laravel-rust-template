#!/usr/bin/env bash
# The one-time setup of a repository made from the template, by an administrator with their own `gh` login (the agents' app cannot
# change settings). It needs no clone: pipe it from the GitHub API.
#
#   gh api repos/RasmusGodske/laravel-rust-template/contents/scripts/setup-repository.sh -H "Accept: application/vnd.github.raw" | bash
#   gh api repos/<owner>/<repo>/contents/scripts/setup-repository.sh -H "Accept: application/vnd.github.raw" | bash -s -- <owner>/<repo>
#
# The repository is the first argument, default RasmusGodske/laravel-rust-template. `--dry-run` changes nothing and asks nothing.
# `--ref=<branch>` reads the settings file from that branch instead of the default one (for a repository whose first pull request
# is not merged yet: pipe the script from the same branch).
#
# What it does, in order. Every step reads the live state first and skips what is already right, so closing the terminal at any point is
# fine: run it again and it picks up where the repository, not a note, says you are.
#   1. gh is logged in as an administrator of the repository (it helps with the login)
#   2. repository options: allow auto-merge, delete head branches, squash merge only
#   3. the ruleset on the default branch: the required checks, no deletion, no force-push, bypass for repository administrators only
#      (the check names and options are in `.github/repository-settings.json`, kept in step with the workflows by a check)
#   4. Renovate is installed (a person does it elsewhere; this checks, and waits or lets you go on)
#   5. the repository secret CLAUDE_CODE_OAUTH_TOKEN exists (same)
#   6. a first release exists (same; it can start it for you)
# It ends with what is done and what is left.
#
# Everything is inside main(), so bash has read the whole script before the first command runs: nothing a command does can eat the
# rest of a script that is piped in. Questions are read from the terminal (/dev/tty), or from the file in SETUP_TTY (the tests).

main() {
    set -uo pipefail
    local DRY=0 REPO="" REF=""
    local arg
    for arg in "$@"; do
        case "$arg" in
            --dry-run) DRY=1 ;;
            --ref=*) REF="${arg#--ref=}" ;;
            */*) REPO="$arg" ;;
            *) echo "Unknown argument: $arg (use: [<owner>/<repo>] [--dry-run] [--ref=<branch>])" >&2; return 2 ;;
        esac
    done
    REPO="${REPO:-RasmusGodske/laravel-rust-template}"
    local GH="${GH_BIN:-gh}"
    local SETTINGS_FILE=".github/repository-settings.json"
    local DONE=() LEFT=()

    say() { printf '%s\n' "$*"; }
    step() { printf '\n── %s\n' "$*"; }
    ok() { say "  ✔ $*"; }
    todo() { say "  ✖ $*"; }
    fail() { printf '✖ %s\n' "$*" >&2; }
    gh_() { "$GH" "$@" </dev/null; }
    api() { "$GH" api "$@" </dev/null; }

    # ask <prompt>: reads one line from the person; empty when nobody can answer (no terminal, or a dry run).
    ask() {
        local reply=""
        [[ $DRY -eq 1 ]] && { echo ""; return; }
        if [[ -n "${SETUP_TTY:-}" ]]; then
            IFS= read -r reply <&3 || reply="q"
            say "  $1 $reply" >&2
        elif ( : </dev/tty ) 2>/dev/null; then
            printf '  %s ' "$1" >/dev/tty
            IFS= read -r reply </dev/tty || reply=""
        fi
        echo "$reply"
    }
    [[ -n "${SETUP_TTY:-}" ]] && exec 3<"$SETUP_TTY"
    local interactive=0
    if [[ $DRY -eq 0 ]] && { [[ -n "${SETUP_TTY:-}" ]] || ( : </dev/tty ) 2>/dev/null; }; then interactive=1; fi

    # wait_for <what is left> <check function> <name for the summary>:
    # a step a person does elsewhere. Checks; when not done, says so and lets the person do it now (Enter checks again, s goes on, q stops).
    wait_for() {
        local label="$1" check="$2"
        while ! "$check"; do
            if [[ $interactive -eq 0 ]]; then LEFT+=("$label"); return 0; fi
            local reply
            reply="$(ask "Press Enter when it is done (to check again), s to go on without it, q to stop:")"
            case "$reply" in
                q|Q) LEFT+=("$label"); summary; return 99 ;;
                s|S) LEFT+=("$label"); return 0 ;;
            esac
        done
        DONE+=("$label")
    }

    summary() {
        step "Summary"
        local item
        for item in ${DONE[@]+"${DONE[@]}"}; do ok "$item"; done
        for item in ${LEFT[@]+"${LEFT[@]}"}; do todo "$item"; done
        if [[ ${#LEFT[@]} -eq 0 ]]; then
            say ""; say "Everything is set up."
        else
            say ""; say "Run it again whenever you like: it checks what is done and does the rest."
        fi
        [[ $DRY -eq 1 ]] && say "(dry run: nothing was changed)"
        return 0
    }

    say "Setting up $REPO"
    say "Checks what is already right and skips it; changes only what differs. Safe to run again, and to stop at any point."

    # 1. ---------------------------------------------------------------------------------------------------------------------------
    step "1. gh is logged in as an administrator of $REPO"
    command -v "$GH" >/dev/null || { fail "gh is not installed: https://cli.github.com"; return 1; }
    command -v jq >/dev/null || { fail "jq is not installed (brew install jq, or apt install jq)."; return 1; }
    local who admin=""
    while true; do
        who="$(gh_ api user --jq .login 2>/dev/null)"
        if [[ -n "$who" ]]; then
            admin="$(api "repos/$REPO" --jq '.permissions.admin' 2>/dev/null)"
            [[ "$admin" == "true" ]] && break
            todo "gh is logged in as $who, who is not an administrator of $REPO (or cannot see it)."
        else
            todo "gh is not logged in."
        fi
        if [[ $interactive -eq 0 ]]; then
            fail "log in with 'gh auth login' as an administrator of $REPO and run this again."; return 1
        fi
        local reply
        reply="$(ask "Log in now with 'gh auth login' (Enter), or q to stop:")"
        [[ "$reply" == "q" || "$reply" == "Q" ]] && { fail "stopped: nothing was changed."; return 1; }
        if [[ -n "${SETUP_TTY:-}" ]]; then continue; fi
        "$GH" auth login </dev/tty >/dev/tty || true
    done
    ok "logged in as $who, administrator of $REPO"
    DONE+=("gh is an administrator of $REPO")
    local branch current
    current="$(api "repos/$REPO")"
    branch="$(echo "$current" | jq -r '.default_branch')"

    local settings
    settings="$(api "repos/$REPO/contents/$SETTINGS_FILE${REF:+?ref=$REF}" -H "Accept: application/vnd.github.raw" 2>/dev/null)" \
        || { fail "$SETTINGS_FILE is not in $REPO (is it on ${REF:-$branch}?)."; return 1; }
    echo "$settings" | jq -e '.repository and .ruleset.name and (.ruleset.required_checks | length > 0)' >/dev/null \
        || { fail "$SETTINGS_FILE is not in the expected shape."; return 1; }

    # 2. ---------------------------------------------------------------------------------------------------------------------------
    step "2. Repository options: auto-merge, delete head branches, squash merge only"
    local wanted key value have changed=0
    wanted="$(echo "$settings" | jq -c '.repository')"
    for key in $(echo "$wanted" | jq -r 'keys[]'); do
        value="$(echo "$wanted" | jq -r --arg k "$key" '.[$k]')"
        have="$(echo "$current" | jq -r --arg k "$key" '.[$k]')"
        if [[ "$have" == "$value" ]]; then
            ok "${key//_/ }: already $value"
        else
            changed=1
            if [[ $DRY -eq 1 ]]; then todo "${key//_/ }: is $have, would set $value"; else say "  … ${key//_/ }: is $have, setting $value"; fi
        fi
    done
    if [[ $changed -eq 1 && $DRY -eq 0 ]]; then
        if echo "$wanted" | "$GH" api -X PATCH "repos/$REPO" --input - --silent; then
            ok "options changed"
        else
            fail "could not change the options"; return 1
        fi
    fi
    [[ $changed -eq 0 ]] && DONE+=("repository options") || { [[ $DRY -eq 1 ]] && LEFT+=("repository options (dry run)") || DONE+=("repository options"); }

    # 3. ---------------------------------------------------------------------------------------------------------------------------
    step "3. Ruleset on the default branch ($branch)"
    local name ruleset existing_id existing_body
    name="$(echo "$settings" | jq -r '.ruleset.name')"
    # Repository administrators bypass (role id 5), nobody else. Required checks need a pull request, so one is required, with no approvals.
    ruleset="$(echo "$settings" | jq -c '{
        name: .ruleset.name,
        target: "branch",
        enforcement: "active",
        conditions: { ref_name: { include: ["~DEFAULT_BRANCH"], exclude: [] } },
        bypass_actors: [ { actor_id: 5, actor_type: "RepositoryRole", bypass_mode: "always" } ],
        rules: [
            { type: "deletion" },
            { type: "non_fast_forward" },
            { type: "pull_request", parameters: { required_approving_review_count: 0, dismiss_stale_reviews_on_push: false, require_code_owner_review: false, require_last_push_approval: false, required_review_thread_resolution: false, allowed_merge_methods: ["squash"] } },
            { type: "required_status_checks", parameters: { strict_required_status_checks_policy: false, do_not_enforce_on_create: false, required_status_checks: [ .ruleset.required_checks[] | { context: . } ] } }
        ]
    }')"
    existing_id="$(api "repos/$REPO/rulesets" --jq ".[] | select(.name == \"$name\") | .id" | head -1)"
    # What matters of a ruleset, in one comparable shape: the rule types, the required checks, the bypass.
    local shape='{ enforcement, bypass: [(.bypass_actors // [])[] | [.actor_type, .actor_id, .bypass_mode]],
                   types: [.rules[].type] | sort,
                   checks: ([.rules[] | select(.type == "required_status_checks") | .parameters.required_status_checks[].context] | sort),
                   merge: ([.rules[] | select(.type == "pull_request") | .parameters.allowed_merge_methods] | flatten | sort) }'
    local required_list; required_list="$(echo "$settings" | jq -r '.ruleset.required_checks | join(", ")')"
    if [[ -n "$existing_id" ]]; then
        existing_body="$(api "repos/$REPO/rulesets/$existing_id")"
        if [[ "$(echo "$existing_body" | jq -c "$shape")" == "$(echo "$ruleset" | jq -c "$shape")" ]]; then
            ok "ruleset \"$name\" ($existing_id): already right (requires $required_list; no deletion, no force-push; administrators bypass)"
            DONE+=("ruleset $name")
        elif [[ $DRY -eq 1 ]]; then
            todo "ruleset \"$name\" ($existing_id) differs: would update it to require $required_list"; LEFT+=("ruleset $name (dry run)")
        elif echo "$ruleset" | "$GH" api -X PUT "repos/$REPO/rulesets/$existing_id" --input - --silent; then
            ok "ruleset \"$name\" ($existing_id) differed: updated to require $required_list"; DONE+=("ruleset $name")
        else fail "could not update the ruleset"; return 1; fi
    elif [[ $DRY -eq 1 ]]; then
        todo "no ruleset \"$name\": would create it, requiring $required_list"; LEFT+=("ruleset $name (dry run)")
    elif echo "$ruleset" | "$GH" api -X POST "repos/$REPO/rulesets" --input - --silent; then
        ok "ruleset \"$name\" created, requiring $required_list; no deletion, no force-push; administrators bypass"; DONE+=("ruleset $name")
    else fail "could not create the ruleset"; return 1; fi

    # 4. ---------------------------------------------------------------------------------------------------------------------------
    step "4. Renovate"
    check_renovate() {
        # Renovate, once installed, opens the Dependency Dashboard issue (renovate.json is in the repository, so no onboarding pull request).
        local found
        found="$(api "repos/$REPO/issues?state=all&per_page=100" --jq '[.[] | select(.title == "Dependency Dashboard")] | length' 2>/dev/null)"
        if [[ "${found:-0}" -gt 0 ]]; then ok "Renovate is installed and working: its Dependency Dashboard issue exists"; return 0; fi
        todo "no Dependency Dashboard issue yet: Renovate is not installed on $REPO, or has not run yet"
        say "      Install it: https://github.com/apps/renovate/installations/new  (choose $REPO; \"scan and alert\" is enough)."
        say "      It opens the issue within a few minutes of being installed."
        return 1
    }
    wait_for "Renovate installed" check_renovate || return 0

    # 5. ---------------------------------------------------------------------------------------------------------------------------
    step "5. The review token (CLAUDE_CODE_OAUTH_TOKEN)"
    check_secret() {
        if api "repos/$REPO/actions/secrets" --jq '.secrets[].name' 2>/dev/null | grep -qx CLAUDE_CODE_OAUTH_TOKEN; then
            ok "the secret CLAUDE_CODE_OAUTH_TOKEN exists"; return 0
        fi
        todo "the secret CLAUDE_CODE_OAUTH_TOKEN is not saved on $REPO"
        say "      Make a token with 'claude setup-token' (it uses your subscription), then save it:"
        say "        gh secret set CLAUDE_CODE_OAUTH_TOKEN -R $REPO"
        return 1
    }
    wait_for "CLAUDE_CODE_OAUTH_TOKEN saved" check_secret || return 0

    # 6. ---------------------------------------------------------------------------------------------------------------------------
    step "6. The first release"
    check_release() {
        local tags
        tags="$(api "repos/$REPO/tags?per_page=1" --jq 'length' 2>/dev/null)"
        if [[ "${tags:-0}" -gt 0 ]]; then ok "a release exists (a tag is on the repository)"; return 0; fi
        todo "no release yet. It is a person's decision, and needs the first pull request merged and its checks green."
        say "      Start it: Actions → Release → Run workflow on $branch  (https://github.com/$REPO/actions/workflows/release.yml)"
        if [[ $interactive -eq 1 ]]; then
            local reply
            reply="$(ask "Start it now? Type yes (or just press Enter to do it yourself):")"
            if [[ "$reply" == "yes" ]]; then
                "$GH" workflow run release.yml -R "$REPO" --ref "$branch" </dev/null && say "      started: watch it at https://github.com/$REPO/actions/workflows/release.yml" \
                    || say "      could not start it from here: use the link above."
            fi
        fi
        return 1
    }
    wait_for "first release" check_release || return 0

    summary
}

main "$@"
exit $?
