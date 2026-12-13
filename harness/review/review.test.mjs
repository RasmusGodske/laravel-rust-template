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

test('the template ships five lenses, each with triggers and numbered points', () => {
    const lenses = loadLenses(REPO);
    assert.deepEqual(
        lenses.map((lens) => lens.name),
        ['acting-on-behalf', 'deep-modules', 'naming', 'security', 'tests'],
    );
    for (const lens of lenses) assert.ok(lens.triggers.length > 0 && lens.points.length >= 5, lens.name);
    assert.ok(existsSync(join(REPO, 'REVIEW.md')));
});
