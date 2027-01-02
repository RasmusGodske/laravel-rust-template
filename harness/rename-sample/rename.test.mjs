import assert from 'node:assert/strict';
import { test } from 'node:test';
import { namesFor, pluralOf, wordsOf } from './forms.mjs';
import { renamePath, renameText } from './rename.mjs';

const invoice = namesFor('invoice');
const base = namesFor('purchase order');
const rename = (text, options, names = invoice) => renameText(text, names, options);

test('a name in words, snake, kebab or Pascal case gives the same words, and a bad name is refused', () => {
    assert.deepEqual(wordsOf('Purchase order'), ['knowledge', 'base']);
    assert.deepEqual(wordsOf('purchase_order'), ['knowledge', 'base']);
    assert.deepEqual(wordsOf('PurchaseOrder'), ['knowledge', 'base']);
    assert.throws(() => wordsOf('7up'), /is not a name/);
});

test('the plural is regular English, and can be said', () => {
    assert.equal(pluralOf('invoice'), 'invoices');
    assert.equal(pluralOf('category'), 'categories');
    assert.equal(pluralOf('box'), 'boxes');
    assert.equal(namesFor('person', 'people').plural.snake, 'people');
    assert.equal(base.plural.snake, 'purchase_orders');
});

test('identifiers follow their own style: Pascal, camel, snake, kebab and screaming, singular and plural', () => {
    const out = rename(
        'struct CarRow; fn list_cars(car_id: Uuid) {} const CAR_SUBJECT: &str = "car"; let visibleCars = carIndexFixture; route("/app/cars"); data-testid="car-rows"; use x::ListCars;',
        {},
        base,
    );
    assert.equal(
        out,
        'struct PurchaseOrderRow; fn list_purchase_orders(purchase_order_id: Uuid) {} const KNOWLEDGE_BASE_SUBJECT: &str = "purchase_order"; let visiblePurchaseOrders = purchaseOrderIndexFixture; route("/app/purchase-orders"); data-testid="purchase-order-rows"; use x::ListPurchaseOrders;',
    );
});

test('a word that only starts like the sample is left alone', () => {
    const text =
        'Card cards LinkCard cargo Cargo.toml carry carries care caret Carol discard scar CARGO_TERM_COLOR hoverCard';
    assert.equal(rename(text, {}), text);
});

test('prose in a string, a comment or a sentence is said in words, with the right article', () => {
    assert.equal(
        rename('button("Create car"); // Every car in the fleet.', {}),
        'button("Create invoice"); // All your invoices.',
    );
    assert.equal(rename('Cars', { kind: 'text' }), 'Invoices');
    assert.equal(rename('A car is a thing. Add a car.', { kind: 'text' }), 'An invoice is a thing. Add an invoice.');
    assert.equal(rename('"a car"', {}, namesFor('sheet')), '"a sheet"');
    assert.equal(rename('Create car', { kind: 'text' }, base), 'Create purchase order');
});

test('a word in quotes alone is an identifier, and a word in backticks in a document is too', () => {
    assert.equal(rename('kind = "car";', {}), 'kind = "invoice";');
    assert.equal(rename('The `CarRow` of a car.', { kind: 'text' }), 'The `InvoiceRow` of an invoice.');
});

test('a translation file: the key is an identifier, the value is prose, and the Danish words change when they are given', () => {
    const line = 'car-index-create-car = Create car';
    assert.equal(rename(line, { kind: 'text' }), 'invoice-index-create-invoice = Create invoice');
    assert.equal(
        rename('car-index-cars = Biler', { kind: 'text', da: { singular: 'faktura', plural: 'fakturaer' } }),
        'invoice-index-invoices = Fakturaer',
    );
    assert.equal(
        rename('x = Opret bil', { kind: 'text', da: { singular: 'faktura', plural: 'fakturaer' } }),
        'x = Opret faktura',
    );
    assert.equal(rename('x = Opret bil', { kind: 'text' }), 'x = Opret bil');
});

test('the path of a file or a folder is renamed by the same rules', () => {
    assert.equal(
        renamePath('src/modules/car/services/car_query_service.rs', invoice),
        'src/modules/invoice/services/invoice_query_service.rs',
    );
    assert.equal(
        renamePath('resources/js/domain-components/modules/car/pages/CarIndexPurePage/CarIndexPurePage.vue', invoice),
        'resources/js/domain-components/modules/invoice/pages/InvoiceIndexPurePage/InvoiceIndexPurePage.vue',
    );
    assert.equal(
        renamePath('database/migrations/2026_12_13_000001_create_cars_table.rs', base),
        'database/migrations/2026_12_13_000001_create_purchase_orders_table.rs',
    );
    assert.equal(renamePath('node_modules/card/index.js', invoice), 'node_modules/card/index.js');
});

test("the sample's sentences about a fleet become sentences about the new thing, key included", () => {
    assert.equal(
        rename('car-index-every-car-in-the-fleet = Every car in the fleet.', { kind: 'text' }),
        'invoice-index-all-your-invoices = All your invoices.',
    );
    assert.equal(
        rename('Who: a person who looks after the fleet.', { kind: 'text' }),
        'Who: a person who looks after the invoices.',
    );
    assert.equal(
        rename('Who: a person who adds a car to the fleet, or corrects one.', { kind: 'text' }),
        'Who: a person who adds an invoice, or corrects one.',
    );
    assert.equal(
        rename('x = Alle bilerne i flåden.', { kind: 'text', da: { singular: 'faktura', plural: 'fakturaer' } }),
        'x = Alle dine fakturaer.',
    );
});

test('a line about the commands themselves is left as it is', () => {
    const line = "| `npm run rename-sample -- <name>` | Renames the sample (the cars) to the project's own thing. |";
    assert.equal(rename(line, { kind: 'text' }), line);
});
