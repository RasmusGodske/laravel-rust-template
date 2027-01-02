import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decide } from './osv-findings.mjs';

const output = (...vulnerabilities) => ({
    results: [{ packages: [{ package: { name: 'a-crate', version: '1.0.0' }, vulnerabilities }] }],
});

test('an unmaintained notice is told and does not stop the build; a vulnerability does', () => {
    const { stops, told } = decide(
        output(
            { id: 'RUSTSEC-2024-0449', summary: 'unmaintained', database_specific: { informational: 'unmaintained' } },
            { id: 'GHSA-xxxx', summary: 'a real one', database_specific: { severity: 'HIGH' } },
        ),
    );
    assert.deepEqual(
        told.map((finding) => finding.id),
        ['RUSTSEC-2024-0449'],
    );
    assert.deepEqual(
        stops.map((finding) => finding.id),
        ['GHSA-xxxx'],
    );
});

test('an unsound crate stops the build, and so does a finding with no word about its kind', () => {
    const { stops, told } = decide(
        output({ id: 'RUSTSEC-1', database_specific: { informational: 'unsound' } }, { id: 'RUSTSEC-2' }),
    );
    assert.equal(told.length, 0);
    assert.deepEqual(
        stops.map((finding) => finding.id),
        ['RUSTSEC-1', 'RUSTSEC-2'],
    );
});

test('nothing found is nothing to stop on', () => {
    assert.deepEqual(decide({ results: [] }), { stops: [], told: [] });
    assert.deepEqual(decide({}), { stops: [], told: [] });
});
