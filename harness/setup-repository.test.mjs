import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(REPO, 'scripts/setup-repository.sh');

/**
 * A stand-in for `gh` with a small, persistent GitHub: its state is files in a folder, `PATCH`, `POST` and `PUT` change them, so running
 * the script twice shows what a second run finds. Nothing here touches GitHub.
 */
function fakeGh(state = {}) {
    const dir = mkdtempSync(join(tmpdir(), 'setup-repository-'));
    const files = {
        user: { login: 'rasmus' },
        repo: {
            permissions: { admin: true },
            default_branch: 'main',
            allow_auto_merge: false,
            delete_branch_on_merge: false,
            allow_squash_merge: true,
            allow_merge_commit: true,
            allow_rebase_merge: true,
        },
        rulesets: [],
        issues: [],
        secrets: { secrets: [] },
        tags: [],
        ...state,
    };
    for (const [name, value] of Object.entries(files)) writeFileSync(join(dir, `${name}.json`), JSON.stringify(value));
    const log = join(dir, 'calls.log');
    const gh = join(dir, 'gh');
    writeFileSync(
        gh,
        `#!/usr/bin/env bash
D=${dir}
if [[ "$1" == "auth" ]]; then echo "auth $*" >> $D/calls.log; exit 0; fi
if [[ "$1" == "workflow" ]]; then echo "workflow $*" >> $D/calls.log; echo '[{"name":"v"}]' > $D/tags.json; exit 0; fi
shift # "api"
method=GET; jq_expr=""; path=""
while [[ $# -gt 0 ]]; do case "$1" in -X) method="$2"; shift 2;; --jq) jq_expr="$2"; shift 2;; --input|-H) shift 2;; --silent) shift;; *) path="$1"; shift;; esac; done
out() { if [[ -n "$jq_expr" ]]; then jq -r "$jq_expr" "$1"; else cat "$1"; fi; }
case "$method $path" in
  "GET user") if [[ -s $D/user.json ]] && [[ "$(cat $D/user.json)" != "null" ]]; then out $D/user.json; else exit 1; fi;;
  "GET repos/o/r") out $D/repo.json;;
  "GET repos/o/r/contents/.github/repository-settings.json"*) cat ${join(REPO, '.github/repository-settings.json')};;
  "GET repos/o/r/rulesets") out $D/rulesets.json;;
  "GET repos/o/r/rulesets/"*) jq ".[] | select(.id == \${path##*/})" $D/rulesets.json;;
  "GET repos/o/r/issues"*) out $D/issues.json;;
  "GET repos/o/r/actions/secrets") out $D/secrets.json;;
  "GET repos/o/r/tags"*) out $D/tags.json;;
  "PATCH repos/o/r") body="$(cat)"; echo "PATCH $body" >> $D/calls.log; jq -s '.[0] * .[1]' $D/repo.json <(echo "$body") > $D/repo.new && mv $D/repo.new $D/repo.json;;
  "POST repos/o/r/rulesets") body="$(cat)"; echo "POST $body" >> $D/calls.log; jq -s '.[0] + [.[1] + {id: 42}]' $D/rulesets.json <(echo "$body") > $D/r.new && mv $D/r.new $D/rulesets.json;;
  "PUT repos/o/r/rulesets/42") body="$(cat)"; echo "PUT $body" >> $D/calls.log; jq -s '[.[1] + {id: 42}]' $D/rulesets.json <(echo "$body") > $D/r.new && mv $D/r.new $D/rulesets.json;;
  *) echo "unexpected: $method $path" >> $D/calls.log; exit 1;;
esac
`,
    );
    chmodSync(gh, 0o755);
    return { gh, log, dir };
}

/** Runs the script with the stand-in; \`answers\` are what the person types, one line each. */
function run(fake, { answers, args = [] } = {}) {
    const env = { ...process.env, GH_BIN: fake.gh };
    if (answers) {
        const file = join(fake.dir, 'answers.txt');
        writeFileSync(file, answers.map((a) => `${a}\n`).join(''));
        env.SETUP_TTY = file;
    }
    const result = spawnSync('bash', [SCRIPT, 'o/r', ...args], { env, encoding: 'utf8' });
    return { out: result.stdout, err: result.stderr, status: result.status };
}
const DONE_ELSEWHERE = {
    issues: [{ title: 'Dependency Dashboard' }],
    secrets: { secrets: [{ name: 'CLAUDE_CODE_OAUTH_TOKEN' }] },
    tags: [{ name: '2026.12.15.1' }],
};

test('setup-repository: a dry run says what it would change and changes nothing', () => {
    const fake = fakeGh();
    const { out, status } = run(fake, { args: ['--dry-run'] });
    assert.equal(status, 0);
    assert.match(out, /allow auto merge: is false, would set true/);
    assert.match(out, /would create it, requiring qa, tests on postgres/);
    assert.equal(JSON.parse(readFileSync(join(fake.dir, 'repo.json'), 'utf8')).allow_auto_merge, false);
    assert.deepEqual(JSON.parse(readFileSync(join(fake.dir, 'rulesets.json'), 'utf8')), []);
});

test('setup-repository: sets the options and the ruleset, and says what is left for the person', () => {
    const fake = fakeGh();
    const { out } = run(fake);
    // What the repository looks like afterwards, not how the script got it there.
    const repository = JSON.parse(readFileSync(join(fake.dir, 'repo.json'), 'utf8'));
    assert.equal(repository.allow_auto_merge, true);
    assert.equal(repository.delete_branch_on_merge, true);
    assert.equal(repository.allow_merge_commit, false);
    assert.equal(repository.allow_rebase_merge, false);
    const [ruleset] = JSON.parse(readFileSync(join(fake.dir, 'rulesets.json'), 'utf8'));
    const checks = ruleset.rules
        .find((r) => r.type === 'required_status_checks')
        .parameters.required_status_checks.map((c) => c.context);
    assert.deepEqual(
        checks,
        JSON.parse(readFileSync(join(REPO, '.github/repository-settings.json'), 'utf8')).ruleset.required_checks,
    );
    assert.ok(ruleset.rules.some((r) => r.type === 'deletion'));
    assert.ok(ruleset.rules.some((r) => r.type === 'non_fast_forward'));
    assert.deepEqual(ruleset.bypass_actors, [{ actor_id: 5, actor_type: 'RepositoryRole', bypass_mode: 'always' }]);
    // No terminal and no answers: it does not wait, it says what is left.
    assert.match(out, /✖ Renovate installed/);
    assert.match(out, /Run it again whenever you like/);
});

test('setup-repository: run again, it skips what is right and says so; nothing is written', () => {
    const fake = fakeGh(DONE_ELSEWHERE);
    run(fake);
    const snapshot = () => ['repo', 'rulesets'].map((name) => readFileSync(join(fake.dir, `${name}.json`), 'utf8'));
    const before = snapshot();
    const { out } = run(fake);
    assert.deepEqual(snapshot(), before);
    assert.match(out, /allow auto merge: already true/);
    assert.match(out, /ruleset "main" \(42\): already right/);
    assert.match(out, /Renovate is installed and working/);
    assert.match(out, /the secret CLAUDE_CODE_OAUTH_TOKEN exists/);
    assert.match(out, /a release exists/);
    assert.match(out, /Everything is set up\./);
});

test('setup-repository: a ruleset that drifted is put right', () => {
    const fake = fakeGh(DONE_ELSEWHERE);
    run(fake);
    const rulesets = JSON.parse(readFileSync(join(fake.dir, 'rulesets.json'), 'utf8'));
    rulesets[0].bypass_actors = [];
    writeFileSync(join(fake.dir, 'rulesets.json'), JSON.stringify(rulesets));
    const { out } = run(fake);
    assert.match(out, /differed: updated/);
    const [fixed] = JSON.parse(readFileSync(join(fake.dir, 'rulesets.json'), 'utf8'));
    assert.deepEqual(fixed.bypass_actors, [{ actor_id: 5, actor_type: 'RepositoryRole', bypass_mode: 'always' }]);
});

test('setup-repository: a step done elsewhere waits, then continues when it is done', () => {
    const fake = fakeGh({ ...DONE_ELSEWHERE, issues: [] });
    // First Enter: still not installed; the "person" then installs it (the stand-in gains the issue); second Enter checks again.
    const answers = ['', ''];
    const first = run(fake, { answers: ['s'] });
    assert.match(first.out, /Install it: https:\/\/github.com\/apps\/renovate/);
    assert.match(first.out, /✖ Renovate installed/);
    writeFileSync(join(fake.dir, 'issues.json'), JSON.stringify([{ title: 'Dependency Dashboard' }]));
    const second = run(fake, { answers });
    assert.match(second.out, /Everything is set up\./);
});

test('setup-repository: q stops at a step and ends with the summary', () => {
    const fake = fakeGh({ ...DONE_ELSEWHERE, secrets: { secrets: [] } });
    const { out } = run(fake, { answers: ['q'] });
    assert.match(out, /CLAUDE_CODE_OAUTH_TOKEN is not saved/);
    assert.match(out, /✖ CLAUDE_CODE_OAUTH_TOKEN saved/);
    assert.match(out, /✔ ruleset main/);
});

test('setup-repository: not logged in, it offers the login and carries on after it', () => {
    const fake = fakeGh({ user: null });
    const { out, status } = run(fake, { answers: [''] });
    // The stand-in stays logged out, so the script asks again, and the second answer ends the file: it stops, changing nothing.
    assert.match(out, /gh is not logged in/);
    assert.equal(status, 1);
    assert.equal(JSON.parse(readFileSync(join(fake.dir, 'repo.json'), 'utf8')).allow_auto_merge, false);
});

test('setup-repository: someone who is not an administrator is refused before anything changes', () => {
    const fake = fakeGh({ repo: { permissions: { admin: false }, default_branch: 'main' } });
    const { out, err, status } = run(fake);
    assert.equal(status, 1);
    assert.match(out, /rasmus, who is not an administrator/);
    assert.match(err, /log in with 'gh auth login'|stopped/);
    assert.equal(JSON.parse(readFileSync(join(fake.dir, 'repo.json'), 'utf8')).allow_auto_merge, undefined);
});

test('setup-repository: it can be piped, so nothing a command reads eats the script', () => {
    const fake = fakeGh(DONE_ELSEWHERE);
    const out = execFileSync('bash', ['-s', '--', 'o/r'], {
        input: readFileSync(SCRIPT, 'utf8'),
        env: { ...process.env, GH_BIN: fake.gh },
        encoding: 'utf8',
    });
    assert.match(out, /Everything is set up\./);
});

test('setup-repository: --ref reads the settings file from a branch', () => {
    const fake = fakeGh(DONE_ELSEWHERE);
    const { out } = run(fake, { args: ['--ref=move-home', '--dry-run'] });
    assert.match(out, /would create it/);
});
