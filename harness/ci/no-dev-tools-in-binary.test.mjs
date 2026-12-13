import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { devToolSymbols } from './no-dev-tools-in-binary.mjs';

const WITH_TESTING =
    '0000000000c28b46 t _RNvXNtCs1v69foflbwv_3app7modules7support7modules7testing7modules13network_guard8services23no_real_network_service20NoRealNetworkService8register';
const WITH_TYPEGEN =
    '0000000000c28b47 t _RNvCs1v69foflbwv_3app7modules7support7modules11development7modules7typegen8provider';
const WITH_DOMAIN_TESTING =
    '0000000000c28b4a t _RNvCs1v69foflbwv_3app7modules8identity7modules7testing8services12sign_in_user';
const FRAMEWORK =
    '0000000000c28b4b t _RINvMNtCs8HRW68bxEUn_7laravel8type_mapNtB3_7TypeMap3getINtNtNtB5_7testing10fake_stack9FakeStackNtCs1DaO6Z4BVW4_3app7modules3car3Car';
const FINE = [
    '0000000000c28b48 t _RNvCs1v69foflbwv_3app7modules7support7modules7runtime7modules4jobs8dispatch',
    '0000000000c28b49 t _RNvCs1v69foflbwv_3app7modules3car8services17car_query_service',
].join('\n');

test('a symbol of the test helpers fails', () => assert.equal(devToolSymbols(`${FINE}\n${WITH_TESTING}`).length, 1));
test('a symbol of type generation fails', () => assert.equal(devToolSymbols(`${FINE}\n${WITH_TYPEGEN}`).length, 1));
test("a symbol of a domain's test helpers fails", () => assert.equal(devToolSymbols(WITH_DOMAIN_TESTING).length, 1));
test('a symbol of the dev seed fails', () =>
    assert.equal(devToolSymbols(`${FINE}\n0000000000c28b4c t _RNvCs1v69foflbwv_3app7seeders8database`).length, 1));
test("the framework's own test code is not ours", () => assert.deepEqual(devToolSymbols(FRAMEWORK), []));
test('runtime and domain symbols pass', () => assert.deepEqual(devToolSymbols(FINE), []));

test('a binary with no symbols of the app proves nothing and fails', () => {
    const run = spawnSync('node', [fileURLToPath(new URL('./no-dev-tools-in-binary.mjs', import.meta.url))], {
        input: '0000000000000000 t _RNvCs_6laravel3foo\n',
        encoding: 'utf8',
    });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /no symbols of the app/);
});
