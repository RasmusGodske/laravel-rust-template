import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const git = (cwd, ...args) =>
    execFileSync('git', ['-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.com', ...args], {
        cwd,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
    });
const write = (root, path, text) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
};

test('harness:update brings harness/ to the newest release and touches nothing outside it', () => {
    // A template with two releases: the second changes a check and adds one.
    const template = mkdtempSync(join(tmpdir(), 'template-'));
    git(template, 'init', '-q', '-b', 'main');
    write(template, 'harness/checks/a.mjs', 'export const version = 1;\n');
    write(template, 'src/app.rs', 'fn template_app() {}\n');
    git(template, 'add', '.');
    git(template, 'commit', '-q', '-m', 'release one');
    git(template, 'tag', 'v0.1.0');
    write(template, 'harness/checks/a.mjs', 'export const version = 2;\n');
    write(template, 'harness/checks/b.mjs', 'export const added = true;\n');
    write(template, 'src/app.rs', 'fn template_app_changed() {}\n');
    git(template, 'add', '.');
    git(template, 'commit', '-q', '-m', 'release two');
    git(template, 'tag', 'v0.2.0');

    // A project made from the first release, with its own code.
    const project = mkdtempSync(join(tmpdir(), 'project-'));
    git(project, 'init', '-q', '-b', 'main');
    write(project, 'harness/checks/a.mjs', 'export const version = 1;\n');
    write(project, 'harness/VERSION', 'v0.1.0\n');
    write(project, 'src/app.rs', 'fn the_projects_own_code() {}\n');
    mkdirSync(join(project, 'harness'), { recursive: true });
    copyFileSync(join(REPO, 'harness/update.sh'), join(project, 'harness/update.sh'));
    git(project, 'add', '.');
    git(project, 'commit', '-q', '-m', 'project');

    execFileSync('bash', ['harness/update.sh'], {
        cwd: project,
        env: {
            ...process.env,
            TEMPLATE_REMOTE: template,
            GIT_AUTHOR_NAME: 'F',
            GIT_AUTHOR_EMAIL: 'f@example.com',
            GIT_COMMITTER_NAME: 'F',
            GIT_COMMITTER_EMAIL: 'f@example.com',
        },
        encoding: 'utf8',
    });

    assert.equal(git(project, 'rev-parse', '--abbrev-ref', 'HEAD').trim(), 'harness-update-v0.2.0');
    assert.equal(readFileSync(join(project, 'harness/checks/a.mjs'), 'utf8'), 'export const version = 2;\n');
    assert.equal(readFileSync(join(project, 'harness/checks/b.mjs'), 'utf8'), 'export const added = true;\n');
    assert.equal(readFileSync(join(project, 'harness/VERSION'), 'utf8').trim(), 'v0.2.0');
    assert.equal(readFileSync(join(project, 'src/app.rs'), 'utf8'), 'fn the_projects_own_code() {}\n');
    const changed = git(project, 'diff', '--name-only', 'main', 'HEAD').split('\n').filter(Boolean);
    assert.ok(
        changed.length > 0 && changed.every((file) => file.startsWith('harness/')),
        `touched outside harness/: ${changed}`,
    );
});
