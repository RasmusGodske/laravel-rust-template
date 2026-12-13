import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextVersion, storeBuildNumber } from './version.mjs';

const noon = new Date('2026-12-14T12:00:00Z');

test('the first release of a day is .1, the next counts from the day`s own tags', () => {
    assert.equal(nextVersion([], noon), '2026.12.14.1');
    assert.equal(nextVersion(['2026.12.13.7', 'v1', 'something'], noon), '2026.12.14.1');
    assert.equal(nextVersion(['2026.12.14.1', '2026.12.14.2', '2026.12.13.9'], noon), '2026.12.14.3');
});
test('a gap does not matter, the highest counter of the day wins, and ten comes after nine', () => {
    assert.equal(nextVersion(['2026.12.14.1', '2026.12.14.9', '2026.12.14.10'], noon), '2026.12.14.11');
});
test('a tag from a later day fails: versions only go up', () => {
    assert.throws(() => nextVersion(['2026.12.15.1'], noon), /only go up/);
});
test('the store build number is the date and a two-digit counter', () => {
    assert.equal(storeBuildNumber('2026.12.14.2'), 26121402);
    assert.equal(storeBuildNumber('2027.01.02.12'), 27010212);
    assert.ok(storeBuildNumber('2026.12.14.3') > storeBuildNumber('2026.12.14.2'));
    assert.ok(storeBuildNumber('2027.01.01.1') > storeBuildNumber('2026.12.31.99'));
    assert.throws(() => storeBuildNumber('2026.12.14.100'), /more than 99/);
    assert.throws(() => storeBuildNumber('v1.2.3'), /not a version/);
});
