import assert from 'node:assert/strict';
import { test } from 'node:test';
import { verdict } from './ci-green.mjs';

test('a green push run is green', () => {
    assert.equal(verdict([{ event: 'push', conclusion: 'success', createdAt: '2026-12-14T10:00:00Z' }]).green, true);
});

test('a full run started by hand is green too: a pipeline that runs on pull requests only can release', () => {
    const runs = [
        { event: 'pull_request', conclusion: 'success', createdAt: '2026-12-14T09:00:00Z' },
        { event: 'workflow_dispatch', conclusion: 'success', createdAt: '2026-12-14T10:00:00Z' },
    ];
    assert.equal(verdict(runs).green, true);
});

test('a run for a pull request alone is not a full run, and says what to do', () => {
    const result = verdict([{ event: 'pull_request', conclusion: 'success', createdAt: '2026-12-14T09:00:00Z' }]);
    assert.equal(result.green, false);
    assert.match(result.reason, /Run workflow/);
    assert.equal(verdict([]).green, false);
});

test('the newest full run decides: a red run after a green one is red, a green one after a red one is green', () => {
    const red = { event: 'workflow_dispatch', conclusion: 'failure', createdAt: '2026-12-14T11:00:00Z' };
    const green = { event: 'push', conclusion: 'success', createdAt: '2026-12-14T10:00:00Z' };
    assert.equal(verdict([green, red]).green, false);
    assert.equal(verdict([{ ...red, createdAt: '2026-12-14T09:00:00Z' }, green]).green, true);
    assert.equal(verdict([{ event: 'push', conclusion: '', createdAt: '2026-12-14T12:00:00Z' }]).green, false);
});
