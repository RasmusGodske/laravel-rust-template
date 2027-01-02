import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const BIN = join(dirname(fileURLToPath(import.meta.url)), 'bin.mjs');

/** A small repository with a sample in it: nested files and folders, a translation file, an icon, a page, a lock file and a file that must be left alone. */
function skeleton() {
    const root = mkdtempSync(join(tmpdir(), 'rename-sample-'));
    const write = (path, text) => {
        mkdirSync(dirname(join(root, path)), { recursive: true });
        writeFileSync(join(root, path), text);
    };
    write('src/modules/car/mod.rs', 'pub struct Car;\n');
    write(
        'src/modules/car/services/car_query_service.rs',
        'pub fn list_cars() -> Vec<Car> { vec![] }\n// Every car in the fleet.\n',
    );
    write('src/modules/car/translations/en.ftl', 'car-index-cars = Cars\ncar-index-create-car = Create car\n');
    write('src/modules/car/translations/da.ftl', 'car-index-cars = Biler\ncar-index-create-car = Opret bil\n');
    write(
        'resources/js/domain-components/modules/car/pages/CarIndexPurePage/CarIndexPurePage.vue',
        "import { Car } from 'lucide-vue-next';\nconst icon = Car;\nconst path = '/app/cars';\n",
    );
    write('database/migrations/2026_01_01_000001_create_cars_table.rs', 'create_table("cars");\n');
    write('CHANGELOG.md', 'The cars were added.\n');
    write('harness/checks/x.mjs', 'const car = 1;\n');
    write('package-lock.json', '{ "name": "car" }\n');
    write('node_modules/card/index.js', 'const card = 1;\n');
    write(
        'AGENTS.md',
        '| `npm run rename-sample -- <name>` | Renames the sample (the cars). |\nThe sample is the cars.\n',
    );
    return root;
}

const run = (root, ...args) => spawnSync('node', [BIN, ...args, '--root', root, '--no-finish'], { encoding: 'utf8' });
const text = (root, path) => readFileSync(join(root, path), 'utf8');

test('the sample is renamed in text and in the names of nested files and folders, and what is not the sample is left alone', () => {
    const root = skeleton();
    const done = run(root, 'invoice', '--da', 'faktura', '--da-plural', 'fakturaer', '--icon', 'Receipt');
    assert.equal(done.status, 0, done.stderr);
    assert.ok(existsSync(join(root, 'src/modules/invoice/services/invoice_query_service.rs')));
    assert.ok(!existsSync(join(root, 'src/modules/car')), 'the old folder is gone');
    assert.ok(
        existsSync(
            join(
                root,
                'resources/js/domain-components/modules/invoice/pages/InvoiceIndexPurePage/InvoiceIndexPurePage.vue',
            ),
        ),
    );
    assert.ok(existsSync(join(root, 'database/migrations/2026_01_01_000001_create_invoices_table.rs')));
    assert.equal(text(root, 'src/modules/invoice/mod.rs'), 'pub struct Invoice;\n');
    assert.equal(
        text(root, 'src/modules/invoice/services/invoice_query_service.rs'),
        'pub fn list_invoices() -> Vec<Invoice> { vec![] }\n// All your invoices.\n',
    );
    assert.equal(
        text(root, 'src/modules/invoice/translations/en.ftl'),
        'invoice-index-invoices = Invoices\ninvoice-index-create-invoice = Create invoice\n',
    );
    assert.equal(
        text(root, 'src/modules/invoice/translations/da.ftl'),
        'invoice-index-invoices = Fakturaer\ninvoice-index-create-invoice = Opret faktura\n',
    );
    // The icon is the one asked for, the path is the new one.
    assert.equal(
        text(
            root,
            'resources/js/domain-components/modules/invoice/pages/InvoiceIndexPurePage/InvoiceIndexPurePage.vue',
        ),
        "import { Receipt } from 'lucide-vue-next';\nconst icon = Receipt;\nconst path = '/app/invoices';\n",
    );
    // The history, the checks' own fixtures, the lock file, a library that only starts like the sample and the command's own line are as they were.
    assert.equal(text(root, 'CHANGELOG.md'), 'The cars were added.\n');
    assert.equal(text(root, 'harness/checks/x.mjs'), 'const car = 1;\n');
    assert.equal(text(root, 'package-lock.json'), '{ "name": "car" }\n');
    assert.equal(text(root, 'node_modules/card/index.js'), 'const card = 1;\n');
    assert.equal(
        text(root, 'AGENTS.md'),
        '| `npm run rename-sample -- <name>` | Renames the sample (the cars). |\nThe sample is the invoices.\n',
    );
});

test('a dry run says what it would do and writes nothing', () => {
    const root = skeleton();
    const done = run(root, 'invoice', '--dry-run');
    assert.equal(done.status, 0, done.stderr);
    assert.match(done.stdout, /Would rename the sample to "invoice"/);
    assert.ok(existsSync(join(root, 'src/modules/car/mod.rs')));
    assert.ok(!existsSync(join(root, 'src/modules/invoice')));
    assert.equal(text(root, 'src/modules/car/mod.rs'), 'pub struct Car;\n');
});

test('a second run, the sample itself and a name that is taken are refused, each with what is wrong', () => {
    const root = skeleton();
    assert.match(run(root, 'car').stderr, /That is the sample itself/);
    mkdirSync(join(root, 'src/modules/invoice'), { recursive: true });
    assert.match(run(root, 'invoice').stderr, /exists already/);
    const renamed = skeleton();
    assert.equal(run(renamed, 'order').status, 0);
    const again = run(renamed, 'order');
    assert.notEqual(again.status, 0);
    assert.match(again.stderr, /renamed already/);
});

test('an irregular plural is said with --plural, and the Danish words stay as they are without --da', () => {
    const root = skeleton();
    assert.equal(run(root, 'person', '--plural', 'people').status, 0);
    assert.equal(
        text(root, 'src/modules/person/translations/en.ftl'),
        'person-index-people = People\nperson-index-create-person = Create person\n',
    );
    assert.equal(
        text(root, 'src/modules/person/translations/da.ftl'),
        'person-index-people = Biler\nperson-index-create-person = Opret bil\n',
    );
});
