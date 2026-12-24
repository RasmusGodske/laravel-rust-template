import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { fanIn } from './fan-in.mjs';
import { globToRegExp, loadLenses } from './lenses.mjs';
import { makePlan } from './plan.mjs';
import { review } from './run.mjs';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REVIEWER = `node ${join(REPO, 'harness/review/fixtures/scripted-reviewer.mjs')}`;
const git = (cwd, ...args) =>
    execFileSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.com', ...args], {
        cwd,
        encoding: 'utf8',
    });
const write = (root, path, text) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
};

/** A repository with the lenses, a good main, and a branch whose handler breaks the acting-on-behalf lens. */
function repository() {
    const root = mkdtempSync(join(tmpdir(), 'review-'));
    git(root, 'init', '-q', '-b', 'main');
    cpSync(join(REPO, 'review'), join(root, 'review'), { recursive: true });
    cpSync(join(REPO, 'REVIEW.md'), join(root, 'REVIEW.md'));
    write(
        root,
        'src/modules/car/handlers.rs',
        'pub async fn store(actor: Actor) {\n    CarOnBehalf::new(&actor).create(input).await;\n}\n',
    );
    write(root, 'docs/note.md', '# note\n');
    git(root, 'add', '.');
    git(root, 'commit', '-q', '-m', 'main');
    git(root, 'switch', '-q', '-c', 'change');
    write(
        root,
        'src/modules/car/handlers.rs',
        'pub async fn store(actor: Actor) {\n    let car = create!(Car { name: "x" }).await;\n}\n',
    );
    git(root, 'add', '.');
    git(root, 'commit', '-q', '-m', 'change');
    return root;
}

test('a lens applies only when a changed file matches its triggers', () => {
    const root = repository();
    const plan = makePlan(root, 'main', 'change');
    const names = plan.applied.map(({ lens }) => lens.name);
    assert.deepEqual(plan.files, ['src/modules/car/handlers.rs']);
    assert.ok(names.includes('acting-on-behalf') && names.includes('security'));
    assert.ok(
        !names.includes('tests') ||
            plan.applied.find(({ lens }) => lens.name === 'tests').files.includes('src/modules/car/handlers.rs'),
    );
    // The same commits give the same plan.
    assert.deepEqual(JSON.stringify(makePlan(root, 'main', 'change')), JSON.stringify(plan));
});

test('review:run on a branch that breaks a lens point reports that point with file and line, and gives the same findings twice', () => {
    const root = repository();
    const calls = join(root, 'calls.txt');
    process.env.REVIEWER_CALLS = calls;
    try {
        const first = review({ root, base: 'main', head: 'change', out: join(root, '.review'), command: REVIEWER });
        const finding = first.findings.find((entry) => entry.lens === 'acting-on-behalf' && entry.point === 3);
        assert.ok(finding, JSON.stringify(first.findings));
        assert.equal(finding.file, 'src/modules/car/handlers.rs');
        assert.equal(finding.line, 2);
        assert.equal(first.verdict, 'changes_requested');
        const callsAfterFirst = readFileSync(calls, 'utf8').split('\n').filter(Boolean).length;

        const second = review({ root, base: 'main', head: 'change', out: join(root, '.review'), command: REVIEWER });
        assert.deepEqual(second.findings, first.findings);
        assert.equal(
            readFileSync(calls, 'utf8').split('\n').filter(Boolean).length,
            callsAfterFirst,
            'the second run asked the reviewer again',
        );
        assert.match(
            readFileSync(join(root, '.review/report.md'), 'utf8'),
            /acting-on-behalf 3\*\* \(src\/modules\/car\/handlers\.rs:2\)/,
        );
    } finally {
        delete process.env.REVIEWER_CALLS;
    }
});

test('a clean branch passes', () => {
    const root = repository();
    git(root, 'switch', '-q', 'main');
    git(root, 'switch', '-q', '-c', 'clean');
    write(
        root,
        'src/modules/car/handlers.rs',
        'pub async fn store(actor: Actor) {\n    CarOnBehalf::new(&actor).create(input).await;\n    CarOnBehalf::new(&actor).index().await;\n}\n',
    );
    git(root, 'add', '.');
    git(root, 'commit', '-q', '-m', 'clean');
    const report = review({ root, base: 'main', head: 'clean', out: join(root, '.review'), command: REVIEWER });
    assert.equal(report.verdict, 'pass');
});

test('a point the reviewer did not answer is a finding, and a finding about a file the lens did not cover is dropped', () => {
    const lens = {
        name: 'x',
        title: 'X',
        points: [
            { n: 1, text: 'one' },
            { n: 2, text: 'two' },
        ],
    };
    const report = fanIn([{ lens, files: ['a.rs'] }], {
        x: { points: [{ n: 1, verdict: 'not_followed', file: 'elsewhere.rs', line: 3, why: 'w' }] },
    });
    assert.deepEqual(
        report.findings.map((entry) => entry.point),
        [2],
    );
    assert.equal(report.dropped.length, 1);
});

test('globs: ** crosses folders, * does not, {a,b} chooses', () => {
    assert.ok(globToRegExp('src/**/*.rs').test('src/modules/car/mod.rs'));
    assert.ok(!globToRegExp('src/*.rs').test('src/modules/car/mod.rs'));
    assert.ok(globToRegExp('resources/js/**/*.{ts,vue}').test('resources/js/a/b.vue'));
});

test('the template ships six lenses, each with triggers and numbered points', () => {
    const lenses = loadLenses(REPO);
    assert.deepEqual(
        lenses.map((lens) => lens.name),
        ['acting-on-behalf', 'deep-modules', 'naming', 'security', 'tests', 'ux-decisions'],
    );
    for (const lens of lenses) assert.ok(lens.triggers.length > 0 && lens.points.length >= 5, lens.name);
    assert.ok(existsSync(join(REPO, 'REVIEW.md')));
});

// --- Rounds: severity, later rounds, skips, the cap, no sandbagging ---

import { ROUND_CAP, embedState, parseClaims, parseSkips, readState, stateOf } from './rounds.mjs';

const OUT = (root) => join(root, '.review');
const run = (root, head, extra = {}) =>
    withEnv({ REVIEW_NO_CACHE: '1' }, () =>
        review({ root, base: 'main', head, out: OUT(root), command: REVIEWER, ...extra }),
    );
const ID = 'acting-on-behalf-3:src/modules/car/handlers.rs';
const GOOD = 'pub async fn store(actor: Actor) {\n    CarOnBehalf::new(&actor).create(input).await;\n}\n';

/** The branch with the mistake, then a push on top of it that fixes it (and, if asked, adds more). */
function pushedFix(root, { message = `Use the service\n\nfixes ${ID}`, extra = null } = {}) {
    write(root, 'src/modules/car/handlers.rs', GOOD);
    if (extra) write(root, extra.path, extra.text);
    git(root, 'add', '.');
    git(root, 'commit', '-q', '-m', message);
}
const withEnv = (env, body) => {
    const before = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]));
    Object.assign(process.env, env);
    try {
        return body();
    } finally {
        for (const [key, value] of Object.entries(before))
            value === undefined ? delete process.env[key] : (process.env[key] = value);
    }
};

test('every finding names a level and what happens if it ships; a nice-to-have never blocks', () => {
    const root = repository();
    const blocker = run(root, 'change');
    const finding = blocker.findings.find((entry) => entry.id === ID);
    assert.equal(finding.severity, 'blocker');
    assert.ok(finding.consequence.length > 0);
    assert.match(readFileSync(join(root, '.review/report.md'), 'utf8'), /blocker: .*\n  If it ships: /);
    const nice = withEnv({ REVIEWER_SEVERITY: 'nice_to_have' }, () => run(root, 'change'));
    assert.equal(nice.verdict, 'pass');
    assert.equal(nice.findings.find((entry) => entry.id === ID).status, 'reported');
});

test('a later round only checks the earlier findings and the lines the push added', () => {
    const root = repository();
    const first = withEnv({ REVIEWER_SEVERITY: 'should_fix' }, () => run(root, 'change'));
    assert.equal(first.verdict, 'changes_requested');
    pushedFix(root);
    const second = run(root, 'HEAD', { previous: stateOf(first) });
    assert.equal(second.round, 2);
    assert.equal(second.verdict, 'pass');
    assert.equal(second.findings.find((entry) => entry.id === ID).status, 'fixed');
    // Not fixed stays open; a later round never raises a should-fix of old code.
    const notFixed = withEnv({ REVIEWER_PREVIOUS: 'not_fixed' }, () => run(root, 'HEAD', { previous: stateOf(first) }));
    assert.equal(notFixed.verdict, 'changes_requested');
    assert.equal(notFixed.findings.find((entry) => entry.id === ID).status, 'open');
});

test('a should-fix can be skipped with a reason the reviewer accepts, a blocker cannot', () => {
    const root = repository();
    const first = withEnv({ REVIEWER_SEVERITY: 'should_fix' }, () => run(root, 'change'));
    write(root, 'docs/note.md', '# note\n\nmore\n');
    git(root, 'add', '.');
    git(root, 'commit', '-q', '-m', `Explain\n\nfixes ${ID}`);
    const skips = { [ID]: 'the handler is generated by a recipe' };
    const skipped = withEnv({ REVIEWER_PREVIOUS: 'skip_accepted' }, () =>
        run(root, 'HEAD', { previous: stateOf(first), skips }),
    );
    assert.equal(skipped.verdict, 'pass');
    assert.equal(skipped.findings.find((entry) => entry.id === ID).status, 'skipped');
    const blockerFirst = run(root, 'change');
    const stillOpen = withEnv({ REVIEWER_PREVIOUS: 'skip_accepted' }, () =>
        run(root, 'HEAD', { previous: stateOf(blockerFirst), skips }),
    );
    assert.equal(stillOpen.verdict, 'changes_requested');
});

test('no sandbagging: a push that names no fix, or adds more than its fixes, is reviewed in full and the round count restarts', () => {
    const root = repository();
    const first = withEnv({ REVIEWER_SEVERITY: 'should_fix' }, () => run(root, 'change'));
    pushedFix(root, { message: 'Tidy up' });
    const unnamed = run(root, 'HEAD', { previous: stateOf(first) });
    assert.equal(unnamed.round, 1);
    assert.match(unnamed.reset, /names no finding/);
    root;
    const other = repository();
    const firstOther = withEnv({ REVIEWER_SEVERITY: 'should_fix' }, () => run(other, 'change'));
    pushedFix(other, { extra: { path: 'src/modules/car/other.rs', text: 'pub fn more() {}\n' } });
    const beyond = withEnv({ REVIEWER_BEYOND: '1' }, () => run(other, 'HEAD', { previous: stateOf(firstOther) }));
    assert.equal(beyond.round, 1);
    assert.match(beyond.reset, /beyond the fixes/);
});

test('after the round cap a should-fix becomes a follow-up, a blocker still blocks, and a blocker is raised in any round', () => {
    const root = repository();
    const should = withEnv({ REVIEWER_SEVERITY: 'should_fix' }, () => run(root, 'change'));
    const past = { ...stateOf(should), round: ROUND_CAP };
    write(root, 'docs/note.md', '# note\n\nmore\n');
    git(root, 'add', '.');
    git(root, 'commit', '-q', '-m', `Explain\n\nfixes ${ID}`);
    const capped = withEnv({ REVIEWER_PREVIOUS: 'not_fixed' }, () => run(root, 'HEAD', { previous: past }));
    assert.equal(capped.round, ROUND_CAP + 1);
    assert.equal(capped.verdict, 'pass');
    assert.equal(capped.findings.find((entry) => entry.id === ID).status, 'follow_up');
    assert.match(readFileSync(join(root, '.review/report.md'), 'utf8'), /Follow-ups/);

    const blocker = run(root, 'change');
    const blocked = withEnv({ REVIEWER_PREVIOUS: 'not_fixed' }, () =>
        run(root, 'HEAD', { previous: { ...stateOf(blocker), round: ROUND_CAP + 4 } }),
    );
    assert.equal(blocked.verdict, 'changes_requested');
    // A new blocker on a line the push added is raised in a later round.
    const fresh = repository();
    const clean = run(fresh, 'change', { previous: null });
    write(
        fresh,
        'src/modules/car/handlers.rs',
        'pub async fn store(actor: Actor) {\n    let car = create!(Car {}).await;\n}\n',
    );
    git(fresh, 'add', '.');
    git(fresh, 'commit', '-q', '-m', `More\n\nfixes ${ID}`);
    const raised = run(fresh, 'HEAD', { previous: stateOf(clean) });
    assert.equal(raised.round, 2);
    assert.ok(raised.findings.some((entry) => entry.status === 'open'));
});

test('the final pass reports blockers only, over the whole change', () => {
    const root = repository();
    const nice = withEnv({ REVIEWER_SEVERITY: 'should_fix', REVIEW_NO_CACHE: '1' }, () =>
        review({
            root,
            base: 'main',
            head: 'change',
            out: join(root, '.review/final'),
            command: REVIEWER,
            final: true,
        }),
    );
    assert.equal(nice.verdict, 'pass');
    const blocker = withEnv({ REVIEW_NO_CACHE: '1' }, () =>
        review({
            root,
            base: 'main',
            head: 'change',
            out: join(root, '.review/final'),
            command: REVIEWER,
            final: true,
        }),
    );
    assert.equal(blocker.verdict, 'changes_requested');
    assert.ok(!/review-state/.test(readFileSync(join(root, '.review/final/report.md'), 'utf8')));
});

test('the same commit again returns the answer already given', () => {
    const root = repository();
    const first = run(root, 'change');
    const again = run(root, 'change', { previous: stateOf(first) });
    assert.equal(again.reused, true);
    assert.equal(again.verdict, first.verdict);
});

test('skips, claims and the state survive the comment they are written in', () => {
    assert.deepEqual(parseSkips(['nothing', `skip ${ID}: generated by a recipe\nthanks`]), {
        [ID]: 'generated by a recipe',
    });
    assert.deepEqual(
        parseClaims(`Fix it\n\nfixes ${ID}, naming-2:a.rs.\nFixes: x-1:b.ts`),
        [ID, 'naming-2:a.rs', 'x-1:b.ts'].sort(),
    );
    const state = { round: 2, head: 'abc', verdict: 'pass', findings: [{ id: 'a-1:b', why: 'x --> y' }] };
    assert.deepEqual(readState(`text\n${embedState(state)}\nmore`), state);
    assert.equal(readState('no marker'), null);
});

import { followUps } from './follow-ups.mjs';
import { fromComments } from './from-comments.mjs';

test('the follow-ups issue lists what the cap let through, and nothing before it', () => {
    const open = { id: 'a-1:f', severity: 'should_fix', file: 'f.rs', line: 3, text: 'x', consequence: 'c', why: 'w' };
    assert.equal(followUps({ findings: [{ ...open, status: 'reported' }] }, 5), '');
    const body = followUps(
        {
            findings: [
                { ...open, status: 'follow_up' },
                { ...open, id: 'b', status: 'reported' },
            ],
        },
        5,
    );
    assert.match(body, /#5/);
    assert.equal(body.split('\n').filter((line) => line.startsWith('- [ ]')).length, 2);
});

test("only the workflow's own comments carry the state, and only the author's carry skips", () => {
    const state = { round: 1, head: 'h', verdict: 'changes_requested', findings: [] };
    const comments = [
        { user: { login: 'someone-else' }, body: `${embedState({ ...state, round: 9 })}\nskip ${ID}: nope` },
        { user: { login: 'github-actions[bot]' }, body: embedState(state) },
        { user: { login: 'author' }, body: `skip ${ID}: because` },
    ];
    const { previous, skips } = fromComments(comments, 'author');
    assert.equal(previous.round, 1);
    assert.deepEqual(skips, { [ID]: 'because' });
});

test('a later round drops a new finding that is not a blocker, and a blocker on a line the push did not add', () => {
    const lens = {
        name: 'x',
        title: 'X',
        points: [
            { n: 1, text: 'one' },
            { n: 2, text: 'two' },
            { n: 3, text: 'three' },
        ],
    };
    const annotated = { x: 'FILE a.rs\n    1  old\n    2 +added\n' };
    const report = fanIn(
        [{ lens, files: ['a.rs'] }],
        {
            x: {
                points: [
                    { n: 1, verdict: 'not_followed', severity: 'should_fix', file: 'a.rs', line: 2, why: 'old rule' },
                    { n: 2, verdict: 'not_followed', severity: 'blocker', file: 'a.rs', line: 1, why: 'on old code' },
                    {
                        n: 3,
                        verdict: 'not_followed',
                        severity: 'blocker',
                        file: 'a.rs',
                        line: 2,
                        why: 'on the new line',
                    },
                ],
            },
        },
        { round: 2, previous: { round: 1, head: 'h', findings: [] }, annotated },
    );
    assert.deepEqual(
        report.findings.map((finding) => finding.point),
        [3],
    );
    assert.deepEqual(
        report.dropped.map((entry) => entry.point),
        [1, 2],
    );
});

test('a skip written after the review is judged by a re-run on the same commit, as the next round', () => {
    const root = repository();
    const first = withEnv({ REVIEWER_SEVERITY: 'should_fix' }, () => run(root, 'change'));
    const skips = { [ID]: 'the handler is generated by a recipe' };
    const judged = withEnv({ REVIEWER_PREVIOUS: 'skip_accepted' }, () =>
        run(root, 'change', { previous: stateOf(first), skips }),
    );
    assert.equal(judged.round, 2);
    assert.equal(judged.verdict, 'pass');
    assert.equal(judged.findings.find((entry) => entry.id === ID).status, 'skipped');
    // Without a skip it is the same answer again.
    assert.equal(run(root, 'change', { previous: stateOf(first) }).reused, true);
});
