import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stale } from './stale-updates.mjs';

const now = new Date('2026-12-20T00:00:00Z');
const pull = (login, createdAt) => ({ number: 1, title: 't', createdAt, author: { login } });

test('a bot proposal older than a week is stale', () => {
    assert.equal(stale([pull('renovate[bot]', '2026-12-10T00:00:00Z')], now).length, 1);
});
test('a fresh proposal, and a person`s pull request of any age, are not', () => {
    assert.equal(
        stale([pull('renovate[bot]', '2026-12-18T00:00:00Z'), pull('someone', '2026-01-01T00:00:00Z')], now).length,
        0,
    );
});
