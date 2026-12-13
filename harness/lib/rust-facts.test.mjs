import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixture } from './fixture.mjs';
import { bare, lastSegment, rustFacts } from './rust-facts.mjs';

const factsOf = (source) => rustFacts(fixture({ 'src/a.rs': source }), ['src']).get('src/a.rs');

test('comments and strings are not code', () => {
    const facts = factsOf('// db::table("x").delete()\nfn f() { let s = "create!(Car {})"; /* Car::destroy(1) */ }\n');
    assert.deepEqual(facts.calls, []);
    assert.deepEqual(facts.paths, []);
    assert.equal(facts.strings.length, 1);
});

test('a call written over several lines is one call, with the line it starts on', () => {
    const facts = factsOf('fn f() {\n    Car\n        ::destroy(\n            1,\n        );\n}\n');
    const call = facts.calls.find((found) => found.kind === 'path');
    assert.equal(bare(call.path), 'Car::destroy');
    assert.equal(call.line, 2);
});

test('a method call knows what it was called on', () => {
    const facts = factsOf('fn f() { CarDeletionOnBehalfService::new(&a).delete(1); }\n');
    const call = facts.calls.find((found) => found.name === 'delete');
    assert.deepEqual(call.chain, ['CarDeletionOnBehalfService::new']);
});

test('a grouped use is one path per name', () => {
    const facts = factsOf('use crate::modules::car::{models::Car, public::CarRow as Row, services::*};\n');
    assert.deepEqual(
        facts.uses.map((use) => use.path),
        ['crate::modules::car::models::Car', 'crate::modules::car::public::CarRow', 'crate::modules::car::services::*'],
    );
});

test('code under cfg(test) and test functions says so', () => {
    const facts = factsOf(
        'fn real() { a(); }\n#[cfg(test)]\nmod tests { fn t() { b(); } }\n#[test]\nfn also() { c(); }\n',
    );
    const byName = Object.fromEntries(facts.calls.map((call) => [call.name, call.in_test]));
    assert.deepEqual(byName, { a: false, b: true, c: true });
});

test('a macro keeps the words before its first string and every string', () => {
    const facts = factsOf('fn f() { tracing::info!(email = %e, "sent {}", 1); }\n');
    const call = facts.calls[0];
    assert.equal(call.kind, 'macro');
    assert.deepEqual(call.leading.slice(0, 2), ['email', 'e']);
    assert.deepEqual(call.strings, ['sent {}']);
});

test('types carry derives, fields and attributes; items carry their visibility', () => {
    const facts = factsOf(
        '#[derive(Serialize, TS)]\n#[model]\npub struct Car { pub can_edit: bool }\npub(crate) fn x() {}\n',
    );
    assert.deepEqual(facts.types[0].derives, ['Serialize', 'TS']);
    assert.deepEqual(facts.types[0].fields, [{ name: 'can_edit', ty: 'bool' }]);
    assert.ok(facts.types[0].attrs.some((attr) => attr.name === 'model'));
    assert.equal(facts.items.find((item) => item.name === 'x').vis.replace(/\s/g, ''), 'pub(crate)');
});

test('a file that does not parse says so and nothing else', () => {
    assert.ok(factsOf('fn f() { let = ; }').error);
});

test('bare and lastSegment ignore spaces and generic arguments', () => {
    assert.equal(bare('Json < Car >'), 'Json');
    assert.equal(lastSegment('a :: b :: C < D >'), 'C');
});
