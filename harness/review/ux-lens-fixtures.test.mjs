import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const FIXTURES = 'review/fixtures/ux-lens';
const LENS = readFileSync('review/lenses/ux-decisions.md', 'utf8');
const points = [...LENS.matchAll(/^(\d+)\. /gm)].map((match) => Number(match[1]));

test('every case of the UX decisions lens has a picture and the answer the lens must give to a point that exists', () => {
    const cases = readdirSync(FIXTURES).filter((name) => statSync(join(FIXTURES, name)).isDirectory());
    assert.ok(cases.length >= 2, 'the lens is tested on pictures');
    for (const name of cases) {
        assert.ok(existsSync(join(FIXTURES, name, 'picture.png')), `${name} has no picture`);
        const expected = JSON.parse(readFileSync(join(FIXTURES, name, 'expected.json'), 'utf8'));
        assert.ok(points.includes(expected.point), `${name}: point ${expected.point} is not a point of the lens`);
        assert.ok(
            ['followed', 'not_followed', 'not_applicable'].includes(expected.answer),
            `${name}: ${expected.answer} is no answer`,
        );
        assert.ok(expected.why.length > 20, `${name} says nothing of why`);
    }
});

test('the cut table of a phone is a case the lens must fail', () => {
    const expected = JSON.parse(readFileSync(join(FIXTURES, 'cut-table-on-a-phone', 'expected.json'), 'utf8'));
    assert.equal(expected.answer, 'not_followed');
});
