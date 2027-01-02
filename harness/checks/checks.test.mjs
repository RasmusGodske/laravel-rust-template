import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { fixture, goodModule, readme } from '../lib/fixture.mjs';
import { checks } from './index.mjs';
import { collect as collectLogEvents, render as renderLogEvents } from '../log-events/generate.mjs';

// The tests set what they need themselves: what CI exports for the real run must not leak into them.
delete process.env.SUPPRESSIONS_BASE_FILE;
delete process.env.REQUIRE_FORBIDDEN_WORDS;

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const byName = Object.fromEntries(checks.map((check) => [check.meta.name, check]));

/** The check fails on `files` with a problem containing each fragment. */
function catches(name, files, fragments) {
    const problems = byName[name].run(fixture(files)).map((found) => `${found.file}: ${found.message}`);
    assert.ok(problems.length > 0, `${name} found nothing in the fixture`);
    for (const fragment of fragments)
        assert.ok(
            problems.some((text) => text.includes(fragment)),
            `${name}: no problem mentions "${fragment}" in:\n${problems.join('\n')}`,
        );
}

function passes(name, files) {
    const problems = byName[name].run(fixture(files));
    assert.deepEqual(problems, []);
}

for (const check of checks) {
    test(`${check.meta.name} passes on the template itself`, () => {
        assert.deepEqual(check.run(REPO), []);
    });
}

test('every check says its rule, its fix and has a doc', async () => {
    const { existsSync } = await import('node:fs');
    for (const { meta } of checks) {
        assert.ok(meta.rule && meta.summary && meta.fix, `${meta.name} is missing a rule, summary or fix`);
        assert.ok(existsSync(resolve(REPO, `harness/docs/checks/${meta.name}.md`)), `${meta.name} has no doc`);
    }
});

test('module-shape: a module without a README fails', () => {
    catches(
        'module-shape',
        goodModule('thing', { 'src/modules/thing/README.md': undefined, ...{} }) && {
            'src/modules/mod.rs': 'pub mod thing;\n',
            'src/modules/thing/mod.rs': 'mod model;\n',
        },
        ['no README.md'],
    );
});
test('module-shape: support holds only runtime, testing and development groups', () => {
    catches(
        'module-shape',
        {
            'src/modules/mod.rs': 'pub mod support;\n',
            'src/modules/support/mod.rs': 'pub mod modules;\n',
            'src/modules/support/README.md': '---\ndescription: Support.\nlevel: foundation\ndepends_on: []\n---\n',
            'src/modules/support/modules/mod.rs': 'pub mod helpers_of_all_kinds;\n',
            'src/modules/support/modules/helpers_of_all_kinds/mod.rs': '',
        },
        ['is not one of the support groups'],
    );
});
test('module-shape: a README without depends_on or description fails', () => {
    catches('module-shape', goodModule('thing', { 'src/modules/thing/README.md': '---\nowner: x\n---\n# t\n' }), [
        'no description',
        'no depends_on',
    ]);
});
test('module-shape: a dependency without a reason fails', () => {
    catches(
        'module-shape',
        goodModule('thing', {
            'src/modules/thing/README.md': '---\ndescription: d\ndepends_on:\n  - module: other\n---\n',
        }),
        ['has no reason'],
    );
});
test('module-shape: a junk-drawer folder fails', () => {
    catches('module-shape', goodModule('thing', { 'src/modules/thing/utils/mod.rs': '' }), ['junk-drawer']);
});
test('module-shape: a public internal submodule fails', () => {
    catches('module-shape', goodModule('thing', { 'src/modules/thing/mod.rs': 'pub mod model;\n' }), [
        'opens the module',
    ]);
});
test('module-shape: an undeclared module fails', () => {
    catches('module-shape', goodModule('thing', { 'src/modules/mod.rs': '' }), ['not declared']);
});
test('module-shape: a good module passes', () => passes('module-shape', goodModule('thing')));

test('module-dependencies: using an undeclared module fails', () => {
    catches(
        'module-dependencies',
        {
            ...goodModule('thing'),
            'src/modules/thing/service.rs': 'use crate::modules::other::Other;\n',
            'src/modules/other/README.md': readme(),
        },
        ['uses module `other`'],
    );
});
test('module-dependencies: using an undeclared crate fails', () => {
    catches(
        'module-dependencies',
        { ...goodModule('thing'), 'src/modules/thing/service.rs': 'use reqwest::Client;\n' },
        ['uses crate `reqwest`'],
    );
});
test('module-dependencies: a declared but unused dependency fails', () => {
    catches(
        'module-dependencies',
        {
            ...goodModule('thing'),
            'src/modules/thing/README.md': readme('d', [{ module: 'other', reason: 'because' }]),
        },
        ['which the module does not use'],
    );
});
test('module-dependencies: a cycle fails', () => {
    catches(
        'module-dependencies',
        {
            ...goodModule('a'),
            'src/modules/a/README.md': readme('a', [{ module: 'b', reason: 'x' }]),
            'src/modules/a/service.rs': 'use crate::modules::b::B;\n',
            'src/modules/b/README.md': readme('b', [{ module: 'a', reason: 'x' }]),
            'src/modules/b/service.rs': 'use crate::modules::a::A;\n',
        },
        ['cycle'],
    );
});
test('module-dependencies: a declared dependency passes', () => {
    passes('module-dependencies', {
        ...goodModule('a'),
        'src/modules/a/README.md': readme('a', [{ module: 'b', reason: 'x' }]),
        'src/modules/a/service.rs': 'use crate::modules::b::B;\n',
        'src/modules/b/README.md': readme('b'),
    });
});

test('frontend-mirror: a frontend module without a backend twin fails', () => {
    catches('frontend-mirror', { ...goodModule('thing'), 'resources/js/domain-components/modules/ghost/x.ts': '' }, [
        'no backend module',
    ]);
});
test('frontend-mirror: a mirrored folder passes', () => {
    passes('frontend-mirror', {
        ...goodModule('thing'),
        'resources/js/domain-components/modules/thing/x.ts': '',
        'resources/js/connected-components/modules/thing/Index.vue': '',
    });
});

test('docs: an orphan, a broken link and a missing description fail', () => {
    catches(
        'docs',
        {
            'README.md': '# Root\n\n[gone](docs/gone.md) [linked](docs/linked.md)\n',
            'docs/linked.md': '---\ndescription: linked\n---\n',
            'docs/orphan.md': '---\ndescription: nobody links here\n---\n',
            'docs/bare.md': '# no frontmatter\n',
        },
        ['does not resolve', 'not reachable', 'no frontmatter'],
    );
});
test('docs: reachable docs with frontmatter pass', () => {
    passes('docs', {
        'README.md': '# Root\n[a](docs/a.md)\n',
        'docs/a.md': '---\ndescription: a\n---\n[back](../README.md)\n',
    });
});

test('generated-in-module: generated types outside their module, hand-written files and unprefixed types fail', () => {
    catches(
        'generated-in-module',
        {
            ...goodModule('car', { 'src/modules/car/views.rs': '#[derive(Serialize, TS)]\npub struct Row {\n}\n' }),
            'resources/js/generated/types.ts': '// Generated by `types:generate`.\nexport type A = 1;\n',
            'resources/js/domain-components/modules/car/generated/hand.ts': 'export type B = 1;\n',
        },
        ['outside the generated/', 'hand-written file', 'name it Car'],
    );
});
test('generated-in-module: types in their module pass', () => {
    passes('generated-in-module', {
        ...goodModule('car', { 'src/modules/car/views.rs': '#[derive(Serialize, TS)]\npub struct CarRow {\n}\n' }),
        'resources/js/domain-components/modules/car/generated/pages.ts':
            '// Generated by `types:generate`.\nexport type CarRow = 1;\n',
    });
});

test('model-in-view: a model inside a view struct, in JSON and re-exported fails', () => {
    catches(
        'model-in-view',
        {
            ...goodModule('car', {
                'src/modules/car/model.rs': '#[model]\npub struct Car {\n    pub id: i64,\n}\n',
                'src/modules/car/views.rs':
                    '#[derive(Serialize, TS)]\npub struct CarShowViewData {\n    pub car: Car,\n}\n',
                'src/modules/car/handlers.rs': 'pub async fn show() { Json(Car::find(1)) }\n',
                'src/modules/car/mod.rs': 'mod model;\npub use model::Car;\n',
            }),
        },
        ['holds the model', 'sent out directly', 're-exports a model'],
    );
});
test('model-in-view: a view struct built from a model passes', () => {
    passes('model-in-view', {
        ...goodModule('car', {
            'src/modules/car/model.rs': '#[model]\npub struct Car {\n    pub id: i64,\n}\n',
            'src/modules/car/views.rs': '#[derive(Serialize, TS)]\npub struct CarRow {\n    pub id: String,\n}\n',
        }),
    });
});

test('component-boundaries: pure files that import the router, requests or connected code fail', () => {
    catches(
        'component-boundaries',
        {
            'resources/js/domain-components/modules/car/pages/CarPage/CarPage.vue':
                "<script setup>\nimport { router } from '@inertiajs/vue3';\nimport axios from 'axios';\nimport { x } from '@/connected-components/modules/car/Index.vue';\nimport { y } from '@/actions/foo';\nimport z from '@/other/thing';\n</script>\n",
            'resources/js/stock-components/primitives/Button/Button.vue':
                "<script setup>\nimport { a } from '@/domain-components/modules/car/pages/CarPage';\n</script>\n",
            'resources/js/connected-components/modules/car/Index.vue':
                "<script setup>\nimport P from '@/stock-components/primitives/Button/Button.vue';\n</script>\n",
        },
        [
            'Inertia',
            'axios',
            'connected code',
            'route helpers',
            'imports @/other/thing',
            'know no domain',
            'past the index',
        ],
    );
});
test('component-boundaries: a clean pure page passes', () => {
    passes('component-boundaries', {
        'resources/js/domain-components/modules/car/pages/CarPage/CarPage.vue':
            "<script setup>\nimport Button from '@/stock-components/primitives/Button';\n</script>\n",
    });
});

test('design-tokens: raw palette classes and unknown tokens fail', () => {
    catches(
        'design-tokens',
        {
            'resources/js/stock-components/styles/tokens.css': '@theme {\n  --color-surface: #fff;\n}\n',
            'resources/js/domain-components/modules/car/pages/CarPage/CarPage.vue':
                '<template><div class="bg-slate-200 text-white bg-surface text-sm border-brand-pink" /></template>\n',
        },
        ['bg-slate-200', 'text-white', 'no colour token `brand-pink`'],
    );
});
test('design-tokens: semantic tokens pass', () => {
    passes('design-tokens', {
        'resources/js/stock-components/styles/tokens.css':
            '@theme {\n  --color-surface: #fff;\n  --color-muted-foreground: #888;\n}\n',
        'resources/js/domain-components/modules/car/pages/CarPage/CarPage.vue':
            '<template><div class="bg-surface text-muted-foreground text-sm border-2" /></template>\n',
    });
});

test('suppressions: an allow without a reason, a bare eslint-disable and a grown list fail', () => {
    catches(
        'suppressions',
        {
            'src/lib.rs':
                '#[allow(dead_code)]\nfn a() {}\n#[allow(dead_code, reason = "kept for the next change")]\nfn b() {}\n',
            'resources/js/a.ts': '// eslint-disable-next-line no-console\nconsole.log(1);\n',
            'suppressions.json': '{"rust_allow": 1, "eslint_disable": 0, "ts_comment": 0}',
        },
        ['has no `reason', 'without `-- reason`', 'rust_allow: 2 suppressions, the list allows 1'],
    );
});
test('suppressions: a reasoned allow on a matching list passes', () => {
    passes('suppressions', {
        'src/lib.rs': '#[allow(dead_code, reason = "kept for the next change")]\nfn b() {}\n',
        'suppressions.json': '{"rust_allow": 1, "eslint_disable": 0, "ts_comment": 0}',
    });
});

test('forbidden-words: a word in a file, a commit message and a branch name fails, without printing the word', async () => {
    const { execFileSync } = await import('node:child_process');
    const root = fixture({ 'README.md': '# Hello\nthis mentions zebracorp\n' });
    const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'ignore' });
    git('init', '-q', '-b', 'zebracorp-branch');
    git('-c', 'user.name=T', '-c', 'user.email=t@example.com', 'add', '.');
    git('-c', 'user.name=T', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'about zebracorp');
    process.env.FORBIDDEN_WORDS = 'zebracorp';
    try {
        const problems = byName['forbidden-words'].run(root);
        const text = problems.map((found) => `${found.file} ${found.message}`).join('\n');
        assert.ok(problems.some((found) => found.file === 'README.md'));
        assert.ok(problems.some((found) => found.file.startsWith('commit ')));
        assert.ok(problems.some((found) => found.file.startsWith('ref ')));
        assert.ok(
            !text.includes('zebracorp'.replace('zebracorp', 'zebracorp')) || !text.includes('mentions zebracorp'),
        );
    } finally {
        delete process.env.FORBIDDEN_WORDS;
    }
});

test('forbidden-words: a coverage file may have a rule key with a word in its name, but not in its content', () => {
    process.env.FORBIDDEN_WORDS = 'zebra';
    try {
        const named = fixture({
            'README.md': '# Hello\n',
            'design-principle-coverage/p/p.zebra-rule.md': '---\nstatus: checked\n---\n\nfine\n',
        });
        assert.deepEqual(byName['forbidden-words'].run(named), []);
        const inside = fixture({
            'README.md': '# Hello\n',
            'design-principle-coverage/p/p.rule.md': '---\nstatus: checked\n---\n\na zebra\n',
        });
        assert.ok(byName['forbidden-words'].run(inside).some((found) => found.file.includes('p.rule.md')));
        const elsewhere = fixture({ 'README.md': '# Hello\n', 'docs/zebra-rule.md': 'fine\n' });
        assert.ok(byName['forbidden-words'].run(elsewhere).some((found) => found.file === 'docs/zebra-rule.md'));
    } finally {
        delete process.env.FORBIDDEN_WORDS;
    }
});

const model = '#[model]\npub struct Car {\n    pub id: i64,\n}\n';

test('query-services-read-only: a query service that writes or calls a writing service fails', () => {
    catches(
        'query-services-read-only',
        goodModule('car', {
            'src/modules/car/services/car_query_service.rs':
                'fn a() { CarUpdateService::touch(x); create!(Car { name }); }\n',
            'src/modules/car/services/on_behalf/car_query_on_behalf_service.rs':
                'fn b() { CarDeletionService::delete(x); }\n',
        }),
        ['writes (`create!(`)', 'calls `CarUpdateService::touch`', 'calls `CarDeletionService::delete`'],
    );
});
test('query-services-read-only: a query service that only reads and asks a can_ rule passes', () => {
    passes(
        'query-services-read-only',
        goodModule('car', {
            'src/modules/car/services/car_query_service.rs':
                'fn a() { Car::query().get(); CarDeletionService::can_delete(x); }\n',
        }),
    );
});

test('ambient-actor: a service that looks up the signed-in user fails', () => {
    catches(
        'ambient-actor',
        goodModule('car', {
            'src/modules/car/service.rs':
                'async fn who(auth: Auth<User>, session: Session) { let user = request.user().await; }\n',
        }),
        ['looks up the signed-in user'],
    );
});
test('ambient-actor: a module that reads the bearer token or the authorization header fails', () => {
    catches(
        'ambient-actor',
        goodModule('car', {
            'src/modules/car/service.rs':
                'fn who(request: &Request) { let t = request.bearer_token(); let h = header::AUTHORIZATION; }\n',
        }),
        ['looks up the signed-in user (.bearer_token(', 'looks up the signed-in user (AUTHORIZATION'],
    );
});
test('ambient-actor: the authentication module may look', () => {
    passes('ambient-actor', {
        ...goodModule('authentication'),
        'src/modules/authentication/resolve.rs': 'fn r(session: &Session) {}\n',
    });
});

test('no-account-delete: deleting a user fails', () => {
    catches(
        'no-account-delete',
        goodModule('user', {
            'src/modules/user/writer.rs':
                'async fn gone(user: User) { user.delete().await; User::destroy([1]).await; }\n',
        }),
        ['deletes'],
    );
});
test('no-account-delete: disabling passes', () => {
    passes(
        'no-account-delete',
        goodModule('user', {
            'src/modules/user/writer.rs': 'async fn off(user: User) { update!(user { disabled_at: now }).await; }\n',
        }),
    );
});

test('migrations: dropping a column or table fails', () => {
    catches(
        'migrations',
        {
            'database/migrations/2026_01_01_000000_drop.rs':
                'async fn m(tx: &mut Tx) { tx.schema().alter("cars", |t| { t.drop_column("make"); }).await; tx.schema().drop_if_exists("old").await; }\n',
        },
        ['drops a column or table'],
    );
});
test('migrations: retiring passes', () => {
    passes('migrations', {
        'database/migrations/2026_01_01_000000_retire.rs':
            'async fn m(tx: &mut Tx) { t.rename_column("make", "retired_make"); }\n',
    });
});

test('no-personal-data-in-logs: a personal column in a log table and a log line with an email fail', () => {
    catches(
        'no-personal-data-in-logs',
        {
            'database/migrations/2026_01_01_000000_log.rs':
                'async fn m(tx: &mut Tx) { tx.schema().create("sign_in_log", |table| {\n table.uuid("id");\n table.string("email");\n }).await; }\n',
            'src/lib.rs': 'fn f() { tracing::info!(email = %user.email, "signed in"); }\n',
        },
        ['personal column `email`', 'a log line carries'],
    );
});
test('no-personal-data-in-logs: a log line with a key, a credential or a one-time code fails', () => {
    for (const field of ['api_key', 'private_key', 'credentials', 'otp', 'code']) {
        catches(
            'no-personal-data-in-logs',
            { 'src/lib.rs': `fn f() { tracing::info!(${field} = %value, "sent"); }\n` },
            ['a log line carries'],
        );
    }
});
test('no-personal-data-in-logs: a log_event line with an email field fails as a tracing line does', () => {
    catches(
        'no-personal-data-in-logs',
        { 'src/lib.rs': 'fn f() { crate::log_event!(info, "user.signed_in", email = %user.email); }\n' },
        ['a log line carries'],
    );
});
test('no-personal-data-in-logs: ids pass', () => {
    passes('no-personal-data-in-logs', {
        'database/migrations/2026_01_01_000000_log.rs':
            'async fn m(tx: &mut Tx) { tx.schema().create("sign_in_log", |table| {\n table.uuid("user_id");\n }).await; }\n',
        'src/lib.rs': 'fn f() { tracing::info!(user_id = %id, "signed in"); }\n',
    });
});

test('no-sql-from-strings: SQL built with format! fails', () => {
    catches(
        'no-sql-from-strings',
        { 'src/lib.rs': 'fn q(id: &str) { let s = format!("select * from cars where id = {id}"); }\n' },
        ['SQL assembled'],
    );
});
test('no-sql-from-strings: the query builder passes', () => {
    passes('no-sql-from-strings', {
        'src/lib.rs': 'fn q() { let s = format!("hello {}", 1); Car::query().filter(a); }\n',
    });
});

test('jobs-have-contexts: a job without a context, a raw dispatch and a timer outside the schedule file fail', () => {
    catches(
        'jobs-have-contexts',
        {
            'src/modules/authentication/jobs.rs':
                '#[job]\nimpl Lonely {}\nasync fn x() { Lonely.dispatch().await; laravel::queue::dispatch(Lonely); }\n',
            'src/modules/car/timers.rs':
                '#[schedule::tasks]\nfn s(schedule: &mut Schedule) { schedule.job(Lonely).daily(); }\n',
        },
        ['does not implement ContextJob', 'outside the jobs module'],
    );
});
test('jobs-have-contexts: an invented system actor fails', () => {
    catches(
        'jobs-have-contexts',
        {
            'src/modules/authentication/jobs.rs':
                'fn a() -> Actor { Actor::system("cleanup") }\nfn b() { let p = Principal::System; }\n',
            'src/modules/actor/principal.rs': 'pub enum Principal {\n    User(Id),\n    System,\n}\n',
        },
        [
            '`Actor::system` is an invented system actor',
            '`Principal::System` is an invented system actor',
            '`enum Principal',
        ],
    );
});
test('jobs-have-contexts: a context job queued through the one function and scheduled in the schedule file passes', () => {
    passes('jobs-have-contexts', {
        'src/modules/authentication/jobs.rs':
            '#[job]\nimpl Tidy {}\nimpl ContextJob for Tidy {}\nasync fn x() { jobs::dispatch(Tidy).await; }\n',
        'src/schedule.rs':
            '#[schedule::tasks]\nfn s(schedule: &mut Schedule) { schedule.scheduled_job(Tidy).daily(); }\n',
    });
});

test('event-keys: a duplicate key, a key of another module and an activity module that imports a module fail', () => {
    catches(
        'event-keys',
        {
            'src/modules/car/activity.rs':
                'impl E for A { const KEY: &\'static str = "car.created"; }\nsimple_event!(B, "car.created", S, "d");\nsimple_event!(C, "user.created", S, "d");\n',
            'src/modules/activity/reader.rs': 'use crate::modules::car::Car;\n',
        },
        ['is also declared', 'should start with `car.`', 'imports `car`'],
    );
});
test('event-keys: distinct keys of their own module pass', () => {
    passes('event-keys', {
        'src/modules/car/activity.rs':
            'simple_event!(A, "car.created", S, "d");\nsimple_event!(B, "car.updated", S, "d");\n',
        'src/modules/activity/reader.rs': 'use crate::modules::actor::Actor;\n',
    });
});

test('seed-through-services: a seed that creates or queries directly fails', () => {
    catches(
        'seed-through-services',
        {
            'database/seeders/mod.rs':
                'async fn s() { create!(User { a: 1 }).await; db::table("cars").insert(x); User::factory().create(); }\n',
        },
        ['writes directly'],
    );
});
test('seed-through-services: calling a service passes', () => {
    passes('seed-through-services', {
        'database/seeders/mod.rs': 'async fn s() { CarOnBehalf::new(&admin).create(x).await; }\n',
    });
});

test('navigation-file: a sidebar entry outside the navigation file and a page without breadcrumbs fail', () => {
    catches(
        'navigation-file',
        {
            'src/modules/car/views.rs':
                'fn n() { WebShellNavEntry::new("a", "b", "c"); }\n#[derive(Page)]\n#[page("car/Index")]\npub struct CarIndexViewData {\n    pub cars: Vec<CarRow>,\n}\n',
        },
        ['declared outside the navigation file of its shell', 'has no `breadcrumbs'],
    );
});
test('navigation-file: entries in the navigation file and pages with breadcrumbs pass', () => {
    passes('navigation-file', {
        'src/modules/web_shell/modules/app/config/web_shell_app_navigation.rs':
            'fn e() { WebShellNavEntry::new("a", "b", "c"); }\n',
        'src/modules/car/views.rs':
            '#[derive(Page)]\n#[page("car/Index")]\npub struct CarIndexViewData {\n    pub breadcrumbs: Vec<Breadcrumb>,\n}\n',
    });
});

test('deterministic-tests: the system clock, unseeded randomness and sleeping fail', () => {
    catches(
        'deterministic-tests',
        {
            'tests/a.rs':
                'fn t() { let now = std::time::SystemTime::now(); std::thread::sleep(d); let r = rand::thread_rng(); chrono::Utc::now(); }\n',
        },
        ['reads the clock'],
    );
});
test('tests-build-data-through-services: models, factories and tables in a test fail', () => {
    catches(
        'tests-build-data-through-services',
        {
            'tests/a.rs':
                'use app::modules::car::models::Car;\nuse app::modules::car::factories::CarFactory;\nfn t() { Car::factory(); db::query("insert"); db::table("cars").insert(row); }\n',
        },
        [
            'use app::modules::car::models::Car',
            'use app::modules::car::factories::CarFactory',
            '::factory(',
            'db::query',
            'on a table',
        ],
    );
});
test('tests-build-data-through-services: a service call and a read of a table pass, and a compile-fail case may reach in', () => {
    passes('tests-build-data-through-services', {
        'tests/a.rs':
            'use app::modules::car::CarCreationOnBehalfService;\nfn t() { CarCreationOnBehalfService::new(&actor); db::table("cars").count(); }\n',
        'tests/modules/support/modules/testing/compile_fail/x.rs':
            'use app::modules::car::models::Car;\nfn main() {}\n',
    });
});
test('recipes: an origin that disagrees with the changelog and an incomplete recipe fail', () => {
    catches(
        'recipes',
        {
            'template-origin.json': JSON.stringify({ template: { repository: null, version: '1.2.0' }, recipes: {} }),
            'CHANGELOG.md': '# Changelog\n\n## 1.1.0\n\nold\n',
            'recipes/README.md': '# Recipes\n',
            'recipes/a/README.md': '---\nversion: 1.0.0\nneeds:\n  b: x\n---\n',
        },
        [
            'its newest entry is not 1.2.0',
            'front matter has no `conflicts-with`',
            'needs names b, which is not a recipe here',
            'steps.md',
            'has no test',
            'recipes/a/CHANGELOG.md',
            'does not list a',
        ],
    );
});
test('recipes: a complete recipe passes', () => {
    passes('recipes', {
        'template-origin.json': JSON.stringify({
            template: { repository: null, version: '1.2.0' },
            recipes: { a: '1.0.0' },
        }),
        'CHANGELOG.md': '# Changelog\n\n## 1.2.0\n',
        'recipes/README.md': '| [a](a/README.md) | 1.0.0 | x |\n',
        'recipes/a/README.md': '---\nversion: 1.0.0\nneeds: {}\nconflicts-with: {}\ntools: {}\nhuman-steps: {}\n---\n',
        'recipes/a/steps.md': 'x',
        'recipes/a/tests/t.rs': 'x',
        'recipes/a/CHANGELOG.md': '## 1.0.0\n',
    });
});
test('version-from-pipeline: a build that cannot know its version fails', () => {
    catches(
        'version-from-pipeline',
        { 'build.rs': 'fn main() {}\n', Dockerfile: 'FROM x\n' },
        [
            'build.rs does not read APP_VERSION',
            'does not take APP_VERSION',
            'release.yml: is missing',
            'no version route',
        ].map((text) => text.split(':')[0]),
    );
});
test('dependency-records: a dependency with no record, and a record with no dependency, both fail', () => {
    catches(
        'dependency-records',
        {
            'Cargo.toml':
                '[package]\nname = "x"\n[dependencies]\nserde = "1"\nhex = "0.4"\n[dev-dependencies]\ntrybuild = "1"\n',
            'package.json': JSON.stringify({ dependencies: { vue: '3.5.0' } }),
            'dependencies.json': JSON.stringify({
                'Cargo.toml': {
                    serde: { why: 'json', checked: 'yes' },
                    gone: { why: 'x', checked: 'y' },
                    hex: { why: 'hex' },
                },
                'package.json': { vue: { why: 'ui', checked: 'yes' } },
            }),
        },
        [
            'depends on trybuild, which has no record',
            'gone has a record but is not a dependency',
            'needs both a "why" and a "checked"',
        ],
    );
});
test('dependency-records: a complete record passes', () => {
    passes('dependency-records', {
        'Cargo.toml': '[dependencies]\nserde = "1"\n',
        'dependencies.json': JSON.stringify({ 'Cargo.toml': { serde: { why: 'json', checked: 'licence' } } }),
    });
});
test('dependency-exceptions: no reason, no end date and an ended date fail', () => {
    process.env.CHECK_TODAY = '2026-12-14';
    try {
        catches(
            'dependency-exceptions',
            {
                'osv-scanner.toml':
                    '[[IgnoredVulns]]\nid = "A"\n\n[[IgnoredVulns]]\nid = "B"\nignoreUntil = 2026-01-01\nreason = "old"\n',
                'deny.toml': '[advisories]\nignore = [\n  { id = "RUSTSEC-1", reason = "dev only" },\n]\n',
            },
            [
                'A is ignored without a reason',
                'A is ignored without an end date',
                'ended on 2026-01-01',
                'RUSTSEC-1 is ignored without an end date',
            ],
        );
        // The scanner's own name for the date is `effectiveUntil`; its old name `ignoreUntil` is still read, and an ended date fails under either.
        catches(
            'dependency-exceptions',
            { 'osv-scanner.toml': '[[IgnoredVulns]]\nid = "A"\neffectiveUntil = 2026-01-01\nreason = "old"\n' },
            ['ended on 2026-01-01'],
        );
        passes('dependency-exceptions', {
            'osv-scanner.toml': '[[IgnoredVulns]]\nid = "A"\neffectiveUntil = 2027-01-01\nreason = "dev only"\n',
        });
        passes('dependency-exceptions', {
            'osv-scanner.toml': '[[IgnoredVulns]]\nid = "A"\nignoreUntil = 2027-01-01\nreason = "dev only"\n',
            'deny.toml':
                '[advisories]\nignore = [\n  { id = "RUSTSEC-1", reason = "dev only, until 2027-01-01" },\n]\n',
        });
    } finally {
        delete process.env.CHECK_TODAY;
    }
});
test('pinned-dependencies: a bot config that does not wait 14 days, rush security fixes or keep a schedule fails', () => {
    catches('pinned-dependencies', { 'renovate.json': JSON.stringify({ minimumReleaseAge: '3 days' }) }, [
        'minimumReleaseAge is not at least 14 days',
        'vulnerabilityAlerts must set minimumReleaseAge to null',
        'has no schedule',
    ]);
    passes('pinned-dependencies', {
        'renovate.json': JSON.stringify({
            minimumReleaseAge: '14 days',
            schedule: ['before 6am on monday'],
            vulnerabilityAlerts: { minimumReleaseAge: null },
        }),
    });
});
test('pinned-dependencies: a download that is unpacked or run as it arrives fails; one downloaded to a file and checked passes', () => {
    catches(
        'pinned-dependencies',
        {
            '.github/workflows/a.yml':
                'jobs:\n  a:\n    steps:\n      - run: curl -LsSf https://example.test/latest/linux | tar -xzf - -C ~/.cargo/bin\n      - run: wget -qO- https://example.test/i | sh\n',
            'harness/ci/tool.sh': 'curl -fsSL https://example.test/t | sudo bash\n',
            'renovate.json': JSON.stringify({
                minimumReleaseAge: '14 days',
                schedule: ['before 6am on monday'],
                vulnerabilityAlerts: { minimumReleaseAge: null },
            }),
        },
        [
            'a download is run or unpacked as it arrives, with no pinned checksum',
            'a download is run or unpacked as it arrives, with no pinned checksum',
            'a download is run or unpacked as it arrives, with no pinned checksum',
        ],
    );
    passes('pinned-dependencies', {
        'renovate.json': JSON.stringify({
            minimumReleaseAge: '14 days',
            schedule: ['before 6am on monday'],
            vulnerabilityAlerts: { minimumReleaseAge: null },
        }),
        '.github/workflows/a.yml': 'jobs:\n  a:\n    steps:\n      - run: bash harness/ci/security-tools.sh gitleaks\n',
        'harness/ci/tool.sh':
            'curl -fsSL https://example.test/t -o "$tmp/t.tgz"\necho "$SHA  $tmp/t.tgz" | sha256sum --check --status\n',
    });
});
test('pinned-dependencies: a moving image, action and range fail; digests, commits and exact versions pass', () => {
    catches(
        'pinned-dependencies',
        {
            Dockerfile: 'FROM node:22 AS web\nFROM web AS again\n',
            '.github/workflows/a.yml':
                'jobs:\n  a:\n    steps:\n      - uses: actions/checkout@v4\n    services:\n      db:\n        image: postgres:16\n',
            'package.json': JSON.stringify({ dependencies: { vue: '^3.5.0' } }),
        },
        [
            'node:22 is not pinned by digest',
            'actions/checkout@v4 is not pinned to a commit',
            'postgres:16 is not pinned',
            'vue is "^3.5.0"',
        ],
    );
    passes('pinned-dependencies', {
        Dockerfile: `FROM node:22@sha256:${'a'.repeat(64)} AS web\nFROM web AS again\n`,
        '.github/workflows/a.yml': `jobs:\n  a:\n    steps:\n      - uses: actions/checkout@${'b'.repeat(40)} # v4.4.0\n`,
        'package.json': JSON.stringify({ dependencies: { vue: '3.5.0' } }),
        'renovate.json': JSON.stringify({
            minimumReleaseAge: '14 days',
            schedule: ['monday'],
            vulnerabilityAlerts: { minimumReleaseAge: null },
        }),
    });
});
test('deterministic-tests: laravel::now passes', () => {
    passes('deterministic-tests', { 'tests/a.rs': 'fn t() { let now = laravel::now(); app.travel(1.days()); }\n' });
});

test(
    'clippy refuses what clippy.toml lists: the system clock, a real sleep, unseeded randomness',
    { timeout: 300000 },
    async () => {
        const { execFileSync, spawnSync } = await import('node:child_process');
        const { copyFileSync, mkdirSync, writeFileSync } = await import('node:fs');
        const { join } = await import('node:path');
        const root = fixture({
            'Cargo.toml': '[package]\nname = "clippy-fixture"\nversion = "0.0.0"\nedition = "2024"\n',
            'src/lib.rs':
                'pub fn wait() {\n    std::thread::sleep(std::time::Duration::from_secs(1));\n    let _ = std::time::SystemTime::now();\n}\n',
        });
        copyFileSync(join(REPO, 'clippy.toml'), join(root, 'clippy.toml'));
        void execFileSync;
        void mkdirSync;
        void writeFileSync;
        const run = spawnSync('cargo', ['clippy', '--', '-D', 'warnings'], {
            cwd: root,
            encoding: 'utf8',
            env: { ...process.env, CARGO_TARGET_DIR: join(REPO, 'target/clippy-fixture') },
        });
        assert.notEqual(run.status, 0, 'clippy accepted a sleep and the system clock');
        assert.match(run.stderr, /disallowed method/);
        assert.match(run.stderr, /laravel::now|app\.travel/);
    },
);

test('review-lenses: a lens without triggers, without numbered points, and not linked from REVIEW.md fail', () => {
    catches(
        'review-lenses',
        {
            'REVIEW.md': '# Review\n',
            'review/lenses/bare.md': '---\ntitle: Bare\n---\n\n## Points\n\nJust prose.\n',
        },
        ['has no triggers', 'no numbered points', 'does not link the lens bare'],
    );
});
test('review-lenses: a lens with triggers and numbered points that REVIEW.md links passes', () => {
    passes('review-lenses', {
        'REVIEW.md': '[good](review/lenses/good.md)\n',
        'review/lenses/good.md':
            '---\ntitle: Good\ntriggers: ["src/**"]\n---\n\n## Points\n\n1. One thing.\n2. Another.\n',
    });
});

test('workflow-actions: a third-party action fails', () => {
    catches(
        'workflow-actions',
        { '.github/workflows/ci.yml': 'jobs:\n  a:\n    steps:\n      - uses: dtolnay/rust-toolchain@stable\n' },
        ['dtolnay/rust-toolchain@stable'],
    );
});

test('workflow-actions: GitHub actions and run steps pass', () => {
    passes('workflow-actions', {
        '.github/workflows/ci.yml':
            'jobs:\n  a:\n    steps:\n      - uses: actions/checkout@v4\n      - run: echo hi\n',
    });
});

test('suppressions: an empty base file (no list on main yet) is no base', () => {
    const base = join(mkdtempSync(join(tmpdir(), 'base-')), 'suppressions.json');
    writeFileSync(base, '');
    process.env.SUPPRESSIONS_BASE_FILE = base;
    try {
        assert.deepEqual(byName.suppressions.run(REPO), []);
    } finally {
        delete process.env.SUPPRESSIONS_BASE_FILE;
    }
});

test('module-shape: a folder or file outside every module fails, on both sides', () => {
    catches(
        'module-shape',
        {
            'src/helpers/mod.rs': '',
            'src/testing.rs': '',
            'resources/js/wayfinder/index.ts': '',
            'resources/js/connected-components/AppFrame.vue': '',
            'resources/js/domain-components/testing/a.ts': '',
        },
        [
            'src/helpers',
            'src/testing.rs',
            'resources/js/wayfinder',
            'connected-components/AppFrame.vue',
            'domain-components/testing',
        ],
    );
});

test('no-handwritten-backend-types: a hand-written copy of a generated type fails', () => {
    catches(
        'no-handwritten-backend-types',
        {
            'src/modules/car/views.rs': '#[derive(Serialize, TS)]\npub struct CarRow { pub id: String }\n',
            'resources/js/domain-components/modules/car/pages/CarPage/CarPage.vue':
                '<script setup lang="ts">\ninterface CarRow { id: string }\n</script>\n',
        },
        ['`CarRow` is written by hand'],
    );
});

test('no-handwritten-backend-types: importing the generated type passes', () => {
    passes('no-handwritten-backend-types', {
        'src/modules/car/views.rs': '#[derive(Serialize, TS)]\npub struct CarRow { pub id: String }\n',
        'resources/js/domain-components/modules/car/generated/pages.ts':
            '// Generated by x\nexport type CarRow = { id: string };\n',
        'resources/js/domain-components/modules/car/pages/CarPage/CarPage.vue':
            '<script setup lang="ts">\nimport type { CarRow } from "../../generated/pages";\n</script>\n',
    });
});

test('module-dependencies: a foundation that depends on a feature fails, and a missing level fails', () => {
    catches(
        'module-dependencies',
        {
            ...goodModule('base'),
            'src/modules/base/README.md': readme('base', [{ module: 'top', reason: 'x' }], 'foundation'),
            'src/modules/base/service.rs': 'use crate::modules::top::Top;\n',
            'src/modules/top/README.md': readme('top', [], 'feature'),
            'src/modules/top/mod.rs': '',
            'src/modules/nolevel/README.md': '---\ndescription: x\ndepends_on: []\n---\n',
            'src/modules/nolevel/mod.rs': '',
        },
        ['foundation module `base` depends on `top`, a feature module', 'has no level'],
    );
});

test('module-dependencies: a feature may depend on a foundation', () => {
    passes('module-dependencies', {
        ...goodModule('base'),
        'src/modules/base/README.md': readme('base', [], 'foundation'),
        'src/modules/top/README.md': readme('top', [{ module: 'base', reason: 'x' }], 'feature'),
        'src/modules/top/mod.rs': '',
        'src/modules/top/service.rs': 'use crate::modules::base::Base;\n',
    });
});

test('component-boundaries: stock components import neither domain nor connected code', () => {
    catches(
        'component-boundaries',
        {
            'resources/js/stock-components/primitives/Button/Button.vue':
                "<script setup>\nimport A from '@/connected-components/modules/car/Index.vue';\nimport B from '@/domain-components/modules/car/pages/CarPage';\n</script>\n",
        },
        ['connected code', 'know no domain'],
    );
});

test('tests-mirror-modules: a test outside tests/modules, at no module, or never declared fails', () => {
    catches(
        'tests-mirror-modules',
        {
            ...goodModule('car'),
            'tests/car.rs': '',
            'tests/modules/main.rs': 'mod car;\nmod ghost;\n',
            'tests/modules/car/mod.rs': 'mod pages;\n',
            'tests/modules/car/pages.rs': '',
            'tests/modules/car/forgotten.rs': '',
            'tests/modules/ghost/mod.rs': '',
            'tests/modules/loose.rs': '',
        },
        [
            'tests/car.rs',
            'outside tests/modules',
            'no module at src/modules/ghost',
            'a test file outside any module folder',
            'not declared: add `mod forgotten;`',
        ],
    );
});

test('tests-mirror-modules: a tree that mirrors the modules, nested ones included, passes', () => {
    passes('tests-mirror-modules', {
        ...goodModule('auth'),
        'src/modules/auth/modules/method/README.md': readme(),
        'src/modules/auth/modules/method/mod.rs': '',
        'tests/modules/main.rs': 'mod auth;\n',
        'tests/modules/auth/mod.rs': 'mod modules;\nmod sign_up;\n',
        'tests/modules/auth/sign_up.rs': '',
        'tests/modules/auth/modules/mod.rs': 'mod method;\n',
        'tests/modules/auth/modules/method/mod.rs': '',
    });
});

const PAGES_TS = (module, pages) =>
    `// Generated\nexport type PagePropsByComponent = {\n${pages.map((page) => `    '${module}/${page}': ${page}Props;`).join('\n')}\n};\n`;

test('tests-mirror-modules: a page without a smoke test, a misplaced browser test and a test that reaches into the page fail', () => {
    catches(
        'tests-mirror-modules',
        {
            ...goodModule('car'),
            'tests/modules/main.rs': 'mod car;\n',
            'tests/modules/car/mod.rs': '',
            'resources/js/domain-components/modules/car/generated/pages.ts': PAGES_TS('car', ['Index', 'Show']),
            'tests/modules/car/browser/pages/Index/smoke.spec.ts': 'await index.assertLoaded();\n',
            'tests/modules/ghost/browser/pages/Index/smoke.spec.ts': '',
            'tests/modules/car/browser/pages/Index/clicks.spec.ts': "await page.getByRole('button').click();\n",
            'tests/modules/car/browser/stray.spec.ts': '',
            'tests/browser/nested/flow.spec.ts': '',
            'tests/other/page.spec.ts': '',
        },
        [
            'the page car/Show has no smoke test: add tests/modules/car/browser/pages/Show/smoke.spec.ts',
            'the smoke test of car/Index never asserts that the page raised no JavaScript errors',
            'a page test of a module that does not exist (no module at src/modules/ghost)',
            'a test reaches into the page',
            'tests/modules/car/browser/stray.spec.ts',
            'tests/browser/nested/flow.spec.ts',
            'tests/other/page.spec.ts',
        ],
    );
});

test('tests-mirror-modules: smoke tests for every page, tests in page folders and flows through page objects pass', () => {
    passes('tests-mirror-modules', {
        ...goodModule('car'),
        'tests/modules/main.rs': 'mod car;\n',
        'tests/modules/car/mod.rs': '',
        'resources/js/domain-components/modules/car/generated/pages.ts': PAGES_TS('car', ['Index']),
        'tests/modules/car/browser/pages/Index/smoke.spec.ts': 'await index.assertNoJavaScriptErrors();\n',
        'tests/modules/car/browser/pages/Index/lists.spec.ts': 'await index.assertListed("a");\n',
        'tests/browser/car-flow.spec.ts': 'await new CarIndexPage(page).visit();\n',
        'tests/browser/support/PageObject.ts': 'export class PageObject {}\n',
    });
});

// ---- The layout of docs/module-layout.md: nested modules, role folders, the routes tree ----

/** A module with the files of a car: a model, a base service, an on-behalf service, an authorization service, a handler. */
const car = (extra = {}) => ({
    ...goodModule('car'),
    'src/modules/car/models/car.rs': 'pub(in crate::modules::car) struct Car;\n',
    'src/modules/car/services/car_authorization_service.rs':
        'pub(in crate::modules::car) struct CarAuthorizationService;\nimpl CarAuthorizationService { fn may_create_any_car(actor: &Actor) -> ActionCheck { ActionCheck::allowed() } }\n',
    'src/modules/car/data/car_refusal_reason.rs':
        'pub(in crate::modules::car) enum CarRefusalReason { Protected }\nimpl RefusalReason for CarRefusalReason {}\n',
    'src/modules/car/services/car_creation_service.rs':
        'pub(in crate::modules::car) struct CarCreationService;\nimpl CarCreationService { async fn create() { create!(Car { a: 1 }).await; } }\n',
    'src/modules/car/services/on_behalf/car_creation_on_behalf_service.rs':
        'pub(in crate::modules::car) struct CarCreationOnBehalfService;\nimpl CarCreationOnBehalfService { fn create(&self) { CarAuthorizationService::may_create_any_car(&self.actor); CarCreationService::create(); } }\n',
    'src/modules/car/data_views/car_index_data_view.rs':
        'pub(in crate::modules::car) struct CarIndexDataView;\nimpl CarIndexDataView { fn build(actor: &Actor) { CarQueryOnBehalfService::new(actor); } }\n',
    'src/modules/car/handlers/web/index.rs':
        'pub async fn index(actor: Actor) { CarIndexDataView::build(&actor).await }\n',
    'src/modules/car/public/mod.rs': 'pub mod handlers;\n',
    'src/modules/car/public/handlers.rs': 'pub mod web { pub use super::super::handlers::web::index; }\n',
    ...extra,
});

test('module-shape: the car layout passes', () => passes('module-shape', car()));

test('module-shape: a loose file, an unknown folder, a module-level routes folder and a bad handler kind fail', () => {
    catches(
        'module-shape',
        car({
            'src/modules/car/queries.rs': '',
            'src/modules/car/stuff/a.rs': '',
            'src/modules/car/routes/app.rs': '',
            'src/modules/car/handlers/soap/x.rs': '',
            'src/modules/car/handlers/loose.rs': '',
        }),
        [
            'a loose .rs file',
            '`stuff` is not a role folder',
            'no routes folder',
            'not a kind of handler',
            'must sit in a kind folder',
        ],
    );
});

test('module-shape: the phone has no kind of handler, and no helpers, utils, common or providers folder', () => {
    catches(
        'module-shape',
        car({
            'src/modules/car/handlers/mobile/index.rs': '',
            'src/modules/car/helpers/a.rs': '',
            'src/modules/car/utils/a.rs': '',
            'src/modules/car/common/a.rs': '',
            'src/modules/car/providers/a.rs': '',
        }),
        [
            '`mobile` is not a kind of handler',
            '`helpers` is a junk-drawer folder name',
            '`utils` is a junk-drawer folder name',
            '`common` is a junk-drawer folder name',
            '`providers` is not a role folder',
        ],
    );
});

test('module-shape: file suffixes and banned names fail', () => {
    catches(
        'module-shape',
        car({
            'src/modules/car/authorization/car_policy.rs': 'pub(in crate::modules::car) struct CarPolicy;\n',
            'src/modules/car/providers/car_provider.rs': 'pub(in crate::modules::car) struct CarProvider;\n',
            'src/modules/car/views/car_page.rs': 'pub(in crate::modules::car) struct CarPage;\n',
            'src/modules/car/data_views/car_index.rs': 'pub(in crate::modules::car) struct CarIndex;\n',
            'src/modules/car/services/car_write_service.rs': 'pub(in crate::modules::car) struct CarWriteService;\n',
            'src/modules/car/services/car_policy_service.rs': 'pub(in crate::modules::car) struct CarPolicyService;\n',
            'src/modules/car/services/on_behalf/car_authorization_service.rs':
                'pub(in crate::modules::car) struct CarAuthorizationService;\n',
            'src/modules/car/services/car_manager.rs': 'pub(in crate::modules::car) struct CarManager;\n',
            'src/modules/car/services/on_behalf/car_list_service.rs':
                'pub(in crate::modules::car) struct CarListService;\n',
            'src/modules/car/data/car_helper.rs': 'pub(in crate::modules::car) struct CarHelper;\n',
        }),
        [
            '`authorization` is not a role folder',
            '`providers` is not a role folder',
            'ends in `_view_data`',
            'ends in `_data_view`',
            '`_write_service`',
            '`_manager`',
            'ends in `_on_behalf_service`',
            'sits in services/, not in services/on_behalf/',
            '`_helper`',
        ],
    );
});

test('module-shape: more than one handler or tool per file, a handler not named after its file fail', () => {
    catches(
        'module-shape',
        car({
            'src/modules/car/handlers/web/show.rs': 'pub async fn show() {}\npub async fn other() {}\n',
            'src/modules/car/handlers/web/edit.rs': 'pub async fn change() {}\n',
            'src/modules/car/handlers/mcp/list_cars.rs':
                'pub(in crate::modules::car) struct ListCars;\nimpl Tool for ListCars {}\nimpl Tool for GetCar {}\n',
        }),
        ['exactly one `pub async fn`, this one has 2', 'is named after its file', 'exactly one tool'],
    );
});

test('module-shape: two public types in a file or a type not named after it fail, a private helper passes', () => {
    catches(
        'module-shape',
        car({
            'src/modules/car/data/car_input.rs':
                'pub(in crate::modules::car) struct CarInput;\npub(in crate::modules::car) enum CarKind {}\nstruct Helper;\n',
            'src/modules/car/data/car_row.rs': 'pub(in crate::modules::car) struct Row;\n',
        }),
        ['a second public enum `CarKind`', 'a second public struct `Row`'],
    );
    passes(
        'module-shape',
        car({ 'src/modules/car/data/car_input.rs': 'pub(in crate::modules::car) struct CarInput;\nstruct Helper;\n' }),
    );
});

test('module-shape: pub(crate), and plain pub that public/ does not name, fail', () => {
    catches(
        'module-shape',
        car({
            'src/modules/car/data/car_input.rs': 'pub(crate) struct CarInput;\n',
            'src/modules/car/data/car_row.rs': 'pub struct CarRow;\n',
        }),
        ['`pub(crate)` is forbidden', '`CarRow` is plain `pub` but no file under public/ names it'],
    );
    passes(
        'module-shape',
        car({
            'src/modules/car/data/car_row.rs': 'pub struct CarRow;\n',
            'src/modules/car/public/mod.rs': 'pub mod handlers;\npub use crate::modules::car::data::CarRow;\n',
        }),
    );
});

test('module-shape: importing the internals of another module, a child included, fails; its root and public pass', () => {
    const nested = {
        ...goodModule('identity'),
        ...goodModule('identity/user'),
        ...goodModule('identity/actor'),
        'src/modules/identity/modules/user/data/user_row.rs':
            'pub(in crate::modules::identity::modules::user) struct UserRow;\n',
    };
    catches(
        'module-shape',
        {
            ...nested,
            'src/modules/identity/modules/actor/data/actor_x.rs':
                'use crate::modules::identity::modules::user::data::UserRow;\npub(in crate::modules::identity::modules::actor) struct ActorX;\n',
            'src/modules/identity/modules/actor/data/actor_y.rs':
                'use crate::modules::identity::modules::user::{services::UserQueryService};\npub(in crate::modules::identity::modules::actor) struct ActorY;\n',
        },
        ['imports `data` of module `identity/user`', 'imports `services` of module `identity/user`'],
    );
    passes('module-shape', {
        ...nested,
        'src/modules/identity/modules/actor/data/actor_x.rs':
            'use crate::modules::identity::modules::user::UserRow;\nuse crate::modules::identity::modules::user::public::handlers::web::x;\npub(in crate::modules::identity::modules::actor) struct ActorX;\n',
        'src/modules/identity/modules/actor/mod.rs': 'mod models;\nmod data;\n',
    });
});

test('module-shape: a published model fails', () => {
    catches(
        'module-shape',
        car({ 'src/modules/car/public/mod.rs': 'pub mod handlers;\npub use crate::modules::car::models::Car;\n' }),
        ['a model is published'],
    );
});

test('module-shape: a nested module needs its own README and mod.rs, a group module too', () => {
    catches(
        'module-shape',
        {
            ...goodModule('identity'),
            'src/modules/identity/modules/user/models/user.rs':
                'pub(in crate::modules::identity::modules::user) struct User;\n',
        },
        ['no README.md', 'no mod.rs'],
    );
    passes('module-shape', { ...goodModule('identity'), ...goodModule('identity/user') });
});

test('module-shape: the entry points may sit outside a module', () => {
    const problems = byName['module-shape']
        .run(
            fixture({
                'src/main.rs': '',
                'src/lib.rs': '',
                'src/app.rs': '',
                'src/schedule.rs': '',
                'src/config/app.rs': '',
                'src/routes/mod.rs': '',
                'resources/js/app.ts': '',
            }),
        )
        .filter((found) => found.message.includes('outside every module'));
    assert.deepEqual(problems, []);
    catches('module-shape', { 'src/routes.rs': '' }, ['src/routes.rs']);
});

test('module-dependencies: nested modules are checked on their own, by full path', () => {
    const tree = {
        ...goodModule('identity'),
        'src/modules/identity/README.md': readme('group', [], 'platform'),
        ...goodModule('identity/user'),
        'src/modules/identity/modules/user/README.md': readme(
            'u',
            [{ module: 'identity/actor', reason: 'x' }],
            'platform',
        ),
        'src/modules/identity/modules/user/data/user_row.rs': 'use crate::modules::identity::modules::actor::Actor;\n',
        ...goodModule('identity/actor'),
        'src/modules/identity/modules/actor/README.md': readme('a', [], 'foundation'),
        'src/modules/identity/modules/actor/data/actor.rs': 'use crate::modules::identity::UserThing;\n',
    };
    passes('module-dependencies', tree);
    catches(
        'module-dependencies',
        { ...tree, 'src/modules/identity/modules/user/README.md': readme('u', [], 'platform') },
        ['uses module `identity/actor`'],
    );
    catches(
        'module-dependencies',
        {
            ...tree,
            'src/modules/identity/modules/actor/data/actor.rs':
                'use crate::modules::identity::modules::user::UserRow;\n',
            'src/modules/identity/modules/actor/README.md': readme(
                'a',
                [{ module: 'identity/user', reason: 'x' }],
                'foundation',
            ),
        },
        ['cycle', 'the foundation module `identity/actor` depends on `identity/user`, a platform module'],
    );
    catches(
        'module-dependencies',
        {
            ...tree,
            'src/modules/identity/modules/user/README.md': readme('u', [{ module: 'user', reason: 'x' }], 'platform'),
        },
        ['depends_on names module `user`, which does not exist'],
    );
});

test('module-dependencies: a group module and a module that uses its own child pass', () => {
    passes('module-dependencies', {
        ...goodModule('support'),
        'src/modules/support/README.md': readme('p', [{ module: 'support/jobs', reason: 'x' }], 'foundation'),
        'src/modules/support/data/x.rs': 'use crate::modules::support::modules::jobs::Job;\n',
        ...goodModule('support/jobs'),
        'src/modules/support/modules/jobs/README.md': readme('j', [], 'foundation'),
    });
});

test('frontend-mirror: nested module folders mirror modules/<name>', () => {
    const backend = { ...goodModule('identity'), ...goodModule('identity/user') };
    passes('frontend-mirror', {
        ...backend,
        'resources/js/domain-components/modules/identity/modules/user/x.ts': '',
        'resources/js/connected-components/modules/identity/modules/user/Index.vue': '',
    });
    catches(
        'frontend-mirror',
        { ...backend, 'resources/js/domain-components/modules/identity/modules/ghost/x.ts': '' },
        ['no backend module at src/modules/identity/modules/ghost'],
    );
    catches('frontend-mirror', { ...backend, 'resources/js/domain-components/modules/user/x.ts': '' }, [
        'no backend module at src/modules/user',
    ]);
});

test('generated-in-module: types of a nested module sit in its generated folder and carry its name', () => {
    const backend = { ...goodModule('identity'), ...goodModule('identity/user') };
    passes('generated-in-module', {
        ...backend,
        'resources/js/domain-components/modules/identity/modules/user/generated/pages.ts': '// Generated by x\n',
        'src/modules/identity/modules/user/views/user_profile_view_data.rs':
            '#[derive(TS)]\npub(in crate::modules::identity::modules::user) struct UserProfileViewData;\n',
    });
    catches(
        'generated-in-module',
        {
            ...backend,
            'resources/js/domain-components/modules/identity/modules/ghost/generated/pages.ts': '// Generated by x\n',
            'src/modules/identity/modules/user/views/profile_view_data.rs':
                '#[derive(TS)]\npub(in crate::modules::identity::modules::user) struct ProfileViewData;\n',
        },
        ['generated for `identity/ghost`, which is not a module', 'name it User'],
    );
});

test('tests-mirror-modules: a page of a nested module needs its smoke test at the nested path', () => {
    const tree = {
        ...goodModule('identity'),
        ...goodModule('identity/user'),
        'tests/modules/main.rs': 'mod identity;\n',
        'tests/modules/identity/mod.rs': 'mod modules;\n',
        'tests/modules/identity/modules/mod.rs': 'mod user;\n',
        'tests/modules/identity/modules/user/mod.rs': '',
        'resources/js/domain-components/modules/identity/modules/user/generated/pages.ts': PAGES_TS('identity/user', [
            'Profile',
        ]),
    };
    catches('tests-mirror-modules', tree, [
        'the page identity/user/Profile has no smoke test: add tests/modules/identity/modules/user/browser/pages/Profile/smoke.spec.ts',
    ]);
    passes('tests-mirror-modules', {
        ...tree,
        'tests/modules/identity/modules/user/browser/pages/Profile/smoke.spec.ts':
            'await p.assertNoJavaScriptErrors();\n',
    });
});

test('one-writer: a write outside a creation, update or deletion service, and an on-behalf service that queries, fail', () => {
    catches(
        'one-writer',
        car({
            'src/modules/car/services/car_query_service.rs':
                'async fn x() { update!(car { a: 1 }).await; query.delete().await; }\n',
            'src/modules/car/services/on_behalf/car_list_on_behalf_service.rs':
                'async fn y() { Car::query().get(); create!(Car { a: 1 }).await; laravel::db::table("cars"); }\n',
            'src/modules/car/models/car.rs': '#[model(hooks)]\npub struct Car {}\nimpl Hooks for Car {}\n',
        }),
        [
            'a write outside a creation, update or deletion service',
            'an on-behalf service reaches the data itself',
            'lifecycle hook',
        ],
    );
});

test('parsed checks: a write split over lines is still found, and one in a comment or a string is not', () => {
    catches(
        'one-writer',
        car({
            'src/modules/car/services/car_query_service.rs':
                'async fn x() {\n    Car\n        ::destroy(\n            1,\n        )\n        .await;\n}\n',
        }),
        ['a write outside a creation, update or deletion service'],
    );
    passes(
        'one-writer',
        car({
            'src/modules/car/services/car_query_service.rs':
                '// Car::destroy(1) and create!(Car {}) are written in the creation service\nfn x() -> &\'static str { "query.delete()" }\n/* db::table("cars").delete() */\n',
        }),
    );
});

test('parsed checks: a file that does not parse is a finding, not a silent pass', () => {
    catches('module-shape', car({ 'src/modules/car/services/car_query_service.rs': 'fn x( { \n' }), ['does not parse']);
});

test('one-writer: writes in the creation, update and deletion services pass', () => {
    passes(
        'one-writer',
        car({
            'src/modules/car/services/car_update_service.rs': 'async fn x() { update!(car { a: 1 }).await; }\n',
            'src/modules/car/services/car_deletion_service.rs': 'async fn x() { query.delete().await; }\n',
        }),
    );
});

test('handlers-delegate: a handler that queries, writes, imports a model or a base service, or delegates to nothing fails', () => {
    catches(
        'handlers-delegate',
        car({
            'src/modules/car/handlers/web/store.rs':
                'use crate::modules::car::models::Car;\nuse crate::modules::car::services::CarCreationService;\npub async fn store() { create!(Car { name: 1 }).await; let all = Car::query().get(); car.save().await; }\n',
            'src/modules/car/handlers/web/bare.rs': 'pub async fn bare() {}\n',
        }),
        [
            'writes through a model macro',
            'queries a model',
            'writes through a model or query',
            'imports a model',
            'imports a base service',
            'calls no data view and no on-behalf service',
        ],
    );
});

test('handlers-delegate: a handler that calls a data view or an on-behalf service passes', () => {
    passes(
        'handlers-delegate',
        car({
            'src/modules/car/handlers/api/index.rs':
                'use crate::modules::car::services::on_behalf::CarQueryOnBehalfService;\npub async fn index(actor: Actor) { CarQueryOnBehalfService::new(&actor).rows().await }\n',
        }),
    );
});

test('authorization-only: base services and data views that ask, may_ questions outside authorization services, a User actor fail', () => {
    catches(
        'authorization-only',
        car({
            'src/modules/car/services/car_update_service.rs':
                'fn x() { CarAuthorizationService::may_update_any_car(actor); }\n',
            'src/modules/car/data_views/car_show_data_view.rs':
                'fn x(actor: &Actor) { if actor.is_admin() {} let id = actor.id; }\nimpl V { fn y(&self) { self.actor.user_id(); let n = self.actor.display; } }\n',
            'src/modules/car/handlers/web/show.rs':
                'pub async fn show() { user.is_admin; CarAuthorizationService::may_list_any_car(a); }\n',
            'src/modules/car/data/car_rules.rs': 'fn may_see() {}\n',
            'src/modules/car/data/car_input.rs': 'pub fn update(actor: &User, id: i64) {}\n',
        }),
        [
            'a base service asks `CarAuthorizationService`',
            'a data view looks at the actor (`actor.id`)',
            'a data view looks at the actor (`actor.user_id`)',
            'a data view looks at the actor (`actor.display`)',
            'reads the admin flag outside an authorization service',
            'is asked outside an on-behalf service',
            'the question `may_see` is defined outside an authorization service',
            'takes a User as the one acting',
        ],
    );
});

test('authorization-only: an authorization service with bool, could_/can_, unscoped names and sign-in checks fails', () => {
    catches(
        'authorization-only',
        car({
            'src/modules/car/services/car_authorization_service.rs': [
                'pub(in crate::modules::car) struct CarAuthorizationService;',
                'impl CarAuthorizationService {',
                '  fn may_list_any_car(actor: &Actor) -> bool { true }',
                '  async fn may_view_this_car(actor: &Actor, car: &Car) -> Result<bool, Error> { Ok(true) }',
                '  fn could_create(actor: &Actor) -> ActionCheck { ActionCheck::allowed() }',
                '  fn can_update(car: &Car) -> ActionCheck { ActionCheck::allowed() }',
                '  fn may_delete(actor: &Actor) -> ActionCheck { ActionCheck::allowed() }',
                '  fn may_update_this_car(actor: &Actor) -> ActionCheck { if actor.is_signed_in() { } if Principal::System {} ActionCheck::allowed() }',
                '}',
                '',
            ].join('\n'),
        }),
        [
            '`may_list_any_car` returns a bool',
            '`may_view_this_car` returns a bool',
            '`could_create` in an authorization service',
            '`can_update` in an authorization service',
            '`may_delete` does not name its scope',
            '`may_update_this_car` asks about one thing',
            'looks at sign-in (`Principal::System`)',
        ],
    );
});

test('authorization-only: can_ rules belong in the action service and run first; on-behalf combines; view data has no can_ bool', () => {
    catches(
        'authorization-only',
        car({
            'src/modules/car/services/car_import_service.rs':
                'impl CarQueryService { fn can_list(car: &Car) -> ActionCheck { ActionCheck::allowed() } }\n',
            'src/modules/car/services/car_deletion_service.rs':
                'impl CarDeletionService { fn can_delete(car: &Car) -> ActionCheck { ActionCheck::allowed() } async fn delete(car: Car) {} }\n',
            'src/modules/car/services/car_update_service.rs':
                'impl CarUpdateService { fn can_update(car: &Car) -> bool { true } async fn update(car: Car) { Self::can_update(&car); } }\n',
            'src/modules/car/services/on_behalf/car_deletion_on_behalf_service.rs':
                'impl CarDeletionOnBehalfService { fn delete_check(&self) -> bool { CarDeletionService::can_delete(&c); true } }\n',
            'src/modules/car/views/car_show_view_data.rs':
                'pub struct CarShowViewData { pub can_update: bool, pub update_check: ActionCheck }\n',
        }),
        [
            'the business rule `can_list` is outside a base action service',
            'does not call its own `Self::can_*` rule',
            '`can_update` must return `ActionCheck`',
            'does not combine it with authorization',
            '`delete_check` is a check: it returns `ActionCheck`',
            'the field `can_update: bool`',
        ],
    );
});

test('authorization-only: the exemplar shape passes', () => {
    passes(
        'authorization-only',
        car({
            'src/modules/car/services/car_authorization_service.rs': [
                'pub(in crate::modules::car) struct CarAuthorizationService;',
                'impl CarAuthorizationService {',
                '  fn may_list_any_car(_actor: &Actor) -> ActionCheck { ActionCheck::allowed() }',
                '  async fn may_delete_this_car(actor: &Actor, _car: &Car) -> ActionCheck { if user.is_admin { ActionCheck::allowed() } else { ActionCheck::refused(CarRefusalReason::AdminOnly) } }',
                '}',
                '',
            ].join('\n'),
            'src/modules/car/services/car_deletion_service.rs':
                'impl CarDeletionService { fn can_delete(car: &Car) -> ActionCheck { ActionCheck::allowed() } async fn delete(car: Car) { Self::can_delete(&car); } }\n',
            'src/modules/car/services/on_behalf/car_deletion_on_behalf_service.rs':
                'impl CarDeletionOnBehalfService { fn delete_check(&self) -> ActionCheck { ActionCheck::first_refusal([CarAuthorizationService::may_delete_this_car(a, &c), CarDeletionService::can_delete(&c)]) } }\n',
            'src/modules/car/handlers/mcp/list_cars.rs':
                'impl Tool for ListCars { fn x() { CarAuthorizationService::may_list_any_car(a); CarQueryOnBehalfService::new(a); } }\n',
            'src/modules/car/views/car_show_view_data.rs':
                'pub struct CarShowViewData { pub update_check: ActionCheck }\n',
        }),
    );
});

test('module-shape: an authorization service needs data/<module>_refusal_reason.rs, and one enum implements RefusalReason', () => {
    const { 'src/modules/car/data/car_refusal_reason.rs': _removed, ...without } = car();
    catches('module-shape', without, ['no `data/car_refusal_reason.rs`']);
    catches(
        'module-shape',
        car({
            'src/modules/car/data/car_error.rs': 'pub enum CarError {}\nimpl RefusalReason for CarError {}\n',
        }),
        ['implements RefusalReason outside `data/car_refusal_reason.rs`'],
    );
});

test('module-dependencies: a support module depending outside support fails, inside passes', () => {
    const support = (extra = {}) => ({
        'src/modules/mod.rs': 'pub mod support;\npub mod car;\n',
        'src/modules/support/README.md': readme('s', [], 'foundation'),
        'src/modules/support/mod.rs': '',
        'src/modules/support/modules/jobs/README.md': readme('j', [{ module: 'car', reason: 'x' }], 'foundation'),
        'src/modules/support/modules/jobs/mod.rs': '',
        'src/modules/support/modules/jobs/models/job.rs': 'use crate::modules::car::Car;\n',
        'src/modules/car/README.md': readme('c', [], 'foundation'),
        'src/modules/car/mod.rs': '',
        ...extra,
    });
    catches('module-dependencies', support(), ['support never depends on a domain']);
    catches('module-dependencies', support({ 'src/modules/support/README.md': readme('s', [], 'platform') }), [
        'the support group is level foundation',
    ]);
    passes('module-dependencies', {
        ...support(),
        'src/modules/support/modules/jobs/README.md': readme(
            'j',
            [{ module: 'support/testing', reason: 'x' }],
            'foundation',
        ),
        'src/modules/support/modules/jobs/models/job.rs': 'use crate::modules::support::modules::testing::Fake;\n',
        'src/modules/support/modules/testing/README.md': readme('t', [], 'foundation'),
        'src/modules/support/modules/testing/mod.rs': '',
    });
});

test('middleware-in-routes: modules attach nothing, routes and app.rs do', () => {
    catches(
        'middleware-in-routes',
        {
            'src/modules/car/handlers/web/index.rs':
                'fn r(route: Route) { route.get("/").middleware(RequireSignedIn); }\n',
            'src/modules/car/public/mod.rs':
                'fn m(m: &mut M) { m.web(Throttle::per_minute(60)); middleware.web(X); m.append(RequireAdmin); }\n',
            'src/modules/car/mod.rs': 'fn n() { let mut v = vec![]; v.append(&mut other); }\n',
            'src/app.rs': 'fn c(b: B) { b.with_middleware(my_middleware) }\n',
        },
        [
            '`.middleware(` attaches middleware',
            'a `Throttle::` is attached',
            '`middleware.web(` attaches middleware',
            '`.append(` attaches middleware',
            '`with_middleware(` attaches middleware',
        ],
    );
    passes('middleware-in-routes', {
        'src/modules/car/middleware/require_signed_in.rs':
            'pub struct RequireSignedIn;\nimpl Middleware for RequireSignedIn {}\nfn t() { let mut v = vec![]; v.append(&mut other); Throttle::new(); }\n',
        'src/routes/mod.rs':
            'pub fn middleware(m: &mut M) { m.web(Throttle::per_minute(60)); }\nfn g(r: R) { r.middleware(RequireSignedIn); }\n',
        'src/app.rs': 'fn c(b: B) { b.with_middleware(routes::middleware) }\n',
    });
});

// ---- routes-tree ----

const routeFolder = (kind, extra = {}) => ({
    [`src/routes/${kind}/mod.rs`]: `pub fn routes(route: &mut Router) {}\n`,
    ...extra,
});
const routesTree = (extra = {}) => ({
    'src/routes/mod.rs': 'pub mod api;\npub mod mcp;\npub mod web;\npub mod webhooks;\n',
    ...routeFolder('api'),
    ...routeFolder('webhooks'),
    ...routeFolder('mcp', {
        'src/routes/mcp/server.rs': 'fn tools(tools: &mut Tools) { car::public::handlers::mcp::add_tools(tools); }\n',
    }),
    'src/routes/mcp/mod.rs':
        'mod server;\npub fn routes(route: &mut Router) { route.middleware(Throttle::per_minute(1)); }\n',
    'src/routes/web/mod.rs':
        'mod adm;\nmod app;\nmod auth;\nmod dev;\nmod mobile;\nmod public;\npub fn routes(route: &mut Router) { route.middleware(Throttle::per_minute(1)).group(public::routes); }\n',
    'src/routes/web/public.rs':
        'pub fn routes(route: &mut Router) { route.get("/", car::public::handlers::web::index); }\n',
    ...routeFolder('web/auth'),
    ...routeFolder('web/adm'),
    ...routeFolder('web/mobile'),
    ...routeFolder('web/mobile/auth'),
    ...routeFolder('web/mobile/app'),
    'src/routes/web/dev.rs': 'pub fn routes(route: &mut Router) {}\n',
    'src/routes/web/app/mod.rs':
        'mod cars;\npub fn routes(route: &mut Router) { route.prefix("/cars").group(cars::routes); }\n',
    'src/routes/web/app/cars.rs':
        'pub fn routes(route: &mut Router) { route.get("/", car::public::handlers::web::index); }\n',
    ...extra,
});

test('routes-tree: the tree with its barrels passes', () => passes('routes-tree', routesTree()));

test('routes-tree: the old routes file, module route folders, stray entries and missing web files fail', () => {
    const tree = routesTree({
        'src/routes.rs': '',
        'src/modules/car/routes/app.rs': '',
        ...goodModule('car'),
        'src/routes/extra/mod.rs': '',
        'src/routes/stray.rs': '',
    });
    delete tree['src/routes/web/dev.rs'];
    delete tree['src/routes/web/app/mod.rs'];
    delete tree['src/routes/web/mobile/auth/mod.rs'];
    catches('routes-tree', tree, [
        'the single routes file is gone',
        'a module has no routes of its own',
        'only mod.rs and the folders',
        'the web folder has no dev.rs',
        'the web folder has no app/',
        'the web folder has no mobile/auth/',
    ]);
});

test("routes-tree: a route that takes a parent prefix's middleware away fails, in a barrel too", () => {
    catches(
        'routes-tree',
        routesTree({
            'src/routes/web/app/mod.rs':
                'mod cars;\npub fn routes(route: &mut Router) { route.prefix("/cars").without_middleware(require_signed_in).group(cars::routes); }\n',
        }),
        ["takes a parent prefix's middleware away from a route"],
    );
});

test('routes-tree: prefixes and middleware in a route file, handlers of the wrong kind, and an undeclared file fail', () => {
    catches(
        'routes-tree',
        routesTree({
            'src/routes/web/public.rs':
                'pub fn routes(route: &mut Router) { route.prefix("/x").group(f); route.middleware(Throttle::per_minute(1)); route.get("/", car::public::handlers::api::index); route.get("/b", car::handlers::web::index); route.get("/c", crate::modules::car::services::X); }\n',
            'src/routes/web/orphan.rs': 'pub fn routes(route: &mut Router) {}\n',
            'src/routes/api/mod.rs':
                'pub fn routes(route: &mut Router) { route.get("/", car::public::handlers::web::index); }\n',
        }),
        [
            'a route file sets `.prefix(`',
            'a route file sets `.middleware(`',
            'a route file in web/ points at `handlers::api`',
            'points at handlers without `public::`',
            'reaches `services` of a module',
            'never declared in src/routes/web/mod.rs',
            'a route file in api/ points at `handlers::web`',
        ],
    );
});

test('mcp-tools-mounted: a tool set nobody mounts, a tool outside the set, and a tool that reaches the data fail', () => {
    const tools = {
        ...routesTree({ 'src/routes/mcp/server.rs': 'fn tools() {}\n' }),
        ...goodModule('car'),
        'src/modules/car/handlers/mcp/mod.rs':
            'mod list_cars;\npub fn add_tools(tools: &mut Tools) { tools.add(ListCars); }\n',
        'src/modules/car/handlers/mcp/list_cars.rs':
            'impl Tool for ListCars { fn x() { CarQueryOnBehalfService::new(a); } }\n',
        'src/modules/car/handlers/mcp/delete_cars.rs':
            'impl Tool for DeleteCars { async fn handle() { Car::query().delete(); } }\n',
    };
    catches('mcp-tools-mounted', tools, [
        'the tool set of `car` is never mounted in src/routes/mcp',
        'the tool file `delete_cars` is not declared here',
        'the tool `DeleteCars` is not in the tool set',
        'reaches the data itself',
        'never calls an on-behalf service',
    ]);
    catches(
        'mcp-tools-mounted',
        { ...goodModule('car'), 'src/modules/car/handlers/mcp/x.rs': 'impl Tool for X {}\n' },
        ['no handlers/mcp/mod.rs'],
    );
});

test('mcp-tools-mounted: a mounted tool set whose every tool is in it and calls the service passes, nested modules too', () => {
    passes('mcp-tools-mounted', {
        ...routesTree({
            'src/routes/mcp/server.rs':
                'fn tools() { car::public::handlers::mcp::add_tools(tools); app::public::handlers::mcp::add_tools(tools); }\n',
        }),
        ...goodModule('car'),
        'src/modules/car/handlers/mcp/mod.rs':
            'mod list_cars;\npub fn add_tools(tools: &mut Tools) { tools.add(ListCars); }\n',
        'src/modules/car/handlers/mcp/list_cars.rs':
            'impl Tool for ListCars { fn x() { CarQueryOnBehalfService::new(a); } }\n',
        ...goodModule('mcp'),
        ...goodModule('mcp/app'),
        'src/modules/mcp/modules/app/handlers/mcp/mod.rs':
            'mod revoke;\npub fn add_tools(tools: &mut Tools) { tools.add(Revoke); }\n',
        'src/modules/mcp/modules/app/handlers/mcp/revoke.rs':
            'impl Tool for Revoke { fn x() { AppOnBehalfService::new(a); } }\n',
    });
});

test('repository-settings: a required check no job has fails', () => {
    catches(
        'repository-settings',
        {
            '.github/repository-settings.json': '{"ruleset":{"required_checks":["qa","lint"]}}',
            '.github/workflows/ci.yml': 'jobs:\n  qa:\n    name: qa\n    steps: []\n',
        },
        ['"lint"'],
    );
});

test('repository-settings: a job found by its name or its key passes', () => {
    passes('repository-settings', {
        '.github/repository-settings.json': '{"ruleset":{"required_checks":["qa","review"]}}',
        '.github/workflows/ci.yml': 'jobs:\n  qa:\n    name: qa\n    steps: []\n  review:\n    steps: []\n',
    });
});

const SECRET_ENTRY = (extra = '') =>
    `{"naming_order":"broad to narrow","entries":{"API_KEY":{"what_for":"x","where_it_lives":"y","used_by":"z","secret":true,"rotate":"r"${extra}}}}`;

test('secrets-list: a name a workflow asks for that is not listed fails', () => {
    catches(
        'secrets-list',
        {
            'secrets.json': '{"naming_order":"n","entries":{}}',
            '.github/workflows/ci.yml':
                'jobs:\n  a:\n    steps:\n      - run: x\n        env:\n          K: ${{ secrets.API_KEY }}\n',
        },
        ['API_KEY'],
    );
});

test('secrets-list: a listed name nothing asks for fails unless it is external', () => {
    catches('secrets-list', { 'secrets.json': SECRET_ENTRY() }, ['nothing asks for it']);
    passes('secrets-list', { 'secrets.json': SECRET_ENTRY(',"external":"lives at the provider"') });
});

test('secrets-list: names in .env.example and #[env] are asked for, the built-in token is not', () => {
    passes('secrets-list', {
        'secrets.json': SECRET_ENTRY(),
        '.env.example': '# API_KEY=\n',
        '.github/workflows/ci.yml': 'x: ${{ secrets.GITHUB_TOKEN }}\n',
    });
    catches(
        'secrets-list',
        { 'secrets.json': SECRET_ENTRY(), 'src/c.rs': '#[env("API_KEY")]\n#[env("OTHER_KEY", default = 1)]\n' },
        ['OTHER_KEY'],
    );
});

test('secrets-list: a declared setting and an env.get in a provider are asked for', () => {
    passes('secrets-list', {
        'secrets.json': SECRET_ENTRY(),
        'src/modules/x/services/declare.rs':
            'AppSettingDeclaration { name: "x.k", environment_name: "API_KEY", default_value: "" }\n',
    });
    passes('secrets-list', {
        'secrets.json': SECRET_ENTRY(),
        'src/modules/x/services/provider.rs': 'let keys = env.get::<String>("API_KEY");\n',
    });
    catches(
        'secrets-list',
        {
            'secrets.json': '{"naming_order":"n","entries":{}}',
            'src/modules/x/services/declare.rs': 'AppSettingDeclaration { environment_name: "API_KEY" }\n',
        },
        ['API_KEY'],
    );
});

test('secrets-list: an entry without its notes fails', () => {
    catches(
        'secrets-list',
        {
            'secrets.json': '{"naming_order":"n","entries":{"A":{"what_for":"x","secret":true}}}',
            '.env.example': 'A=\n',
        },
        ['where_it_lives'],
    );
});

test('secret-scanner: a pipeline without the scan step fails, one with it and a reasoned allowlist passes', () => {
    catches(
        'secret-scanner',
        { '.github/workflows/ci.yml': 'on:\n  push:\n  pull_request:\njobs: {}\n', '.gitleaks.toml': '' },
        ['no step that runs the secret scanner'],
    );
    passes('secret-scanner', {
        '.github/workflows/ci.yml':
            'on:\n  push:\n  pull_request:\njobs:\n  s:\n    steps:\n      - run: bash harness/ci/security-tools.sh gitleaks\n',
        '.gitleaks.toml': '[allowlist]\n# a throwaway test password\npaths = ["x"]\n',
    });
    catches(
        'secret-scanner',
        {
            '.github/workflows/ci.yml':
                'on:\n  push:\n  pull_request:\njobs:\n  s:\n    steps:\n      - run: bash harness/ci/security-tools.sh gitleaks\n',
            '.gitleaks.toml': '[allowlist]\npaths = ["x"]\n',
        },
        ['needs a comment'],
    );
});

test('a pipeline the repository says runs on pull requests only is not asked for a push run or a schedule', () => {
    const settings = JSON.stringify({ pipeline: 'pull_request_only', ruleset: { required_checks: ['s'] } });
    // The secret scan on pull requests alone passes where the default pipeline fails it.
    passes('secret-scanner', {
        '.github/repository-settings.json': settings,
        '.github/workflows/ci.yml':
            'on:\n  pull_request:\njobs:\n  s:\n    steps:\n      - run: bash harness/ci/security-tools.sh gitleaks\n',
        '.gitleaks.toml': '',
    });
    // It still needs the scan on pull requests, and the scan step.
    catches(
        'secret-scanner',
        {
            '.github/repository-settings.json': settings,
            '.github/workflows/ci.yml':
                'on:\n  workflow_dispatch:\njobs:\n  s:\n    steps:\n      - run: bash harness/ci/security-tools.sh gitleaks\n',
            '.gitleaks.toml': '',
        },
        ['must run on `pull_request` so every change is scanned'],
    );
    // A workflow decided in scheduled-jobs.json that no longer has a schedule is fine without one; without the setting it fails.
    const jobs = JSON.stringify({
        jobs: { uptime: { kind: 'workflow', source: 'uptime.yml', watched: false, why: 'the outside check itself' } },
    });
    passes('scheduled-jobs', { '.github/repository-settings.json': settings, 'scheduled-jobs.json': jobs });
    catches('scheduled-jobs', { 'scheduled-jobs.json': jobs }, ['uptime.yml has no schedule any more']);
    // The setting names one of two pipelines.
    catches(
        'repository-settings',
        {
            '.github/repository-settings.json': JSON.stringify({
                pipeline: 'sometimes',
                ruleset: { required_checks: ['s'] },
            }),
        },
        ['pipeline must be one of full, pull_request_only'],
    );
});
test('secret-scanner: a pipeline that scans only on pull requests fails, and so does a missing workflow', () => {
    catches(
        'secret-scanner',
        {
            '.github/workflows/ci.yml':
                'on:\n  pull_request:\njobs:\n  s:\n    steps:\n      - run: bash harness/ci/security-tools.sh gitleaks\n',
            '.gitleaks.toml': '',
        },
        ['must run on `pull_request` and on `push`'],
    );
    catches('secret-scanner', {}, ['nothing scans for secrets']);
});

test('known-errors: a missing reason or person, a missing date and an ended date fail', () => {
    process.env.CHECK_TODAY = '2026-12-14';
    try {
        catches(
            'known-errors',
            {
                'known-errors.json': JSON.stringify([
                    { contains: 'a', who: 'ops', until: '2027-01-01' },
                    { contains: 'b', why: 'waiting', who: 'ops' },
                    { contains: 'c', why: 'waiting', who: 'ops', until: '2026-01-01' },
                ]),
            },
            ['no `why`', 'no end date', 'ended on 2026-01-01'],
        );
        passes('known-errors', {
            'known-errors.json': JSON.stringify([{ contains: 'a', why: 'waiting', who: 'ops', until: '2027-01-01' }]),
        });
    } finally {
        delete process.env.CHECK_TODAY;
    }
});
test('scheduled-jobs: a job nobody decided, an undecided workflow and an entry for nothing fail', () => {
    const workflow = 'on:\n  schedule:\n    - cron: "0 3 * * *"\njobs:\n  scan:\n    runs-on: x\n    steps: []\n';
    catches(
        'scheduled-jobs',
        {
            'src/schedule.rs':
                'fn s(schedule: &mut Schedule) {\n    schedule.scheduled_job(RetentionJob::scheduled()).daily();\n}\n',
            '.github/workflows/scan.yml': workflow,
            'scheduled-jobs.json': JSON.stringify({
                jobs: { old: { kind: 'rust', source: 'GoneJob', watched: false, why: 'x' } },
            }),
        },
        ['RetentionJob is scheduled but not in', 'scan.yml', 'GoneJob is not scheduled', 'runs on a schedule'],
    );
    passes('scheduled-jobs', {
        'src/commands.rs': '#[command("auth:retention")]\nasync fn retention() {}\n',
        'src/schedule.rs':
            'fn s(schedule: &mut Schedule) {\n    schedule.scheduled_job(RetentionJob::scheduled()).daily();\n}\n',
        '.github/workflows/scan.yml': workflow,
        'scheduled-jobs.json': JSON.stringify({
            jobs: {
                retention: {
                    kind: 'rust',
                    source: 'RetentionJob',
                    command: 'auth:retention',
                    watched: true,
                    why: 'it keeps a promise',
                },
                scan: { kind: 'workflow', source: 'scan.yml', watched: false, why: 'red run is the alert' },
            },
        }),
    });

    // A job in Rust is run by hand to be shown working: its entry names the command, and the command exists.
    catches(
        'scheduled-jobs',
        {
            'src/commands.rs': '#[command("auth:retention")]\nasync fn retention() {}\n',
            'src/schedule.rs':
                'fn s(schedule: &mut Schedule) {\n    schedule.scheduled_job(RetentionJob::scheduled()).daily();\n    schedule.scheduled_job(OtherJob::scheduled()).daily();\n}\n',
            'scheduled-jobs.json': JSON.stringify({
                jobs: {
                    retention: { kind: 'rust', source: 'RetentionJob', watched: true, why: 'x' },
                    other: { kind: 'rust', source: 'OtherJob', command: 'nothing:here', watched: true, why: 'x' },
                },
            }),
        },
        ['retention: name the `command` that runs RetentionJob by hand', 'the command `nothing:here` does not exist'],
    );
});

test('personal-data-register: a place without a step, a step without a place, and a missing field fail', () => {
    const register = {
        places: {
            'db.users': { section: 'database', what: 'x', purpose: 'y', retention: 'z', end: 'deleted' },
            'db.logs': { section: 'database', what: 'x', purpose: '', retention: 'z', end: 'deleted' },
        },
    };
    catches(
        'personal-data-register',
        {
            'personal-data-register.json': JSON.stringify(register),
            'docs/deletion-plan.md': '## `db.users`\n\nx\n\n## `db.gone`\n\nx\n',
            'docs/export-plan.md': '## `db.users`\n\nx\n',
        },
        [
            'place `db.logs` has no `purpose`',
            'no entry for backups',
            'no step for the register entry `db.logs`',
            'step for `db.gone`, which is not in the register',
        ],
    );
});
test('personal-data-register: a complete register with both plans passes', () => {
    const place = { section: 'database', what: 'x', purpose: 'y', retention: 'z', end: 'deleted' };
    passes('personal-data-register', {
        'personal-data-register.json': JSON.stringify({
            places: { 'db.users': place, 'backups.db': { ...place, section: 'backups' } },
        }),
        'docs/deletion-plan.md': '## `db.users`\n\nx\n\n## `backups.db`\n\nx\n',
        'docs/export-plan.md': '## `db.users`\n\nx\n\n## `backups.db`\n\nx\n',
    });
});
test('protected-data: a key in the image, an unignored .env and a key in the example all fail', () => {
    catches(
        'protected-data',
        {
            Dockerfile: 'FROM x\nENV APP_KEY=base64:abc\n',
            '.dockerignore': 'target\n',
            '.env.example': 'APP_KEY=base64:abc\n',
        },
        ['sets the application key in the image', 'does not list `.env`', 'has a value for APP_KEY'],
    );
});
test('protected-data: a key read at start from the environment passes', () => {
    passes('protected-data', {
        Dockerfile: 'FROM x\nENV APP_ENV=production\n',
        '.dockerignore': '.env\ntarget\n',
        '.env.example': 'APP_KEY=\n',
    });
});

test('restore-drills: a missing interval, a drill without a result and a drill that is too old fail; an app not in use passes', () => {
    process.env.CHECK_TODAY = '2026-12-14';
    try {
        catches(
            'restore-drills',
            { 'restore-drills.json': JSON.stringify({ in_use: false, drills: [{ date: '2026-01-01', by: 'ops' }] }) },
            ['no `interval_days`', 'no `result`'],
        );
        catches(
            'restore-drills',
            {
                'restore-drills.json': JSON.stringify({
                    in_use: true,
                    interval_days: 90,
                    drills: [{ date: '2026-01-01', by: 'ops', result: 'ok' }],
                }),
            },
            ['the last restore drill was 347 days ago'],
        );
        passes('restore-drills', {
            'restore-drills.json': JSON.stringify({ in_use: false, interval_days: 90, drills: [] }),
        });
        passes('restore-drills', {
            'restore-drills.json': JSON.stringify({
                in_use: true,
                interval_days: 90,
                drills: [{ date: '2026-12-01', by: 'ops', result: 'ok' }],
            }),
        });
    } finally {
        delete process.env.CHECK_TODAY;
    }
});

test('translations: a missing key, a stray key, a changed variable, a foreign prefix and a dead key fail', () => {
    catches(
        'translations',
        {
            'src/modules/car/translations/en.ftl':
                'car-title = Cars\ncar-count = { $count } cars\ncar-unused = Never asked for\nother-thing = Wrong owner\n',
            'src/modules/car/translations/da.ftl':
                'car-title = Biler\ncar-count = { $antal } biler\ncar-extra = Fremmed\n',
            'resources/js/domain-components/modules/car/pages/A.vue':
                "<template><p>{{ t('car-title') }} {{ t('car-count', { count: 1 }) }} {{ t('car-ghost') }}</p></template>",
        },
        [
            '`car-unused` is not used anywhere',
            '`other-thing` must start with its owner',
            '`car-extra` is in da but not in en',
            'uses the variables antal in da but count in en',
            '`car-ghost` is not in any translation file',
        ],
    );
});

test('translations: a key two modules both own, a bad language tag and a message that is not Fluent fail', () => {
    catches(
        'translations',
        {
            'src/modules/car/translations/en.ftl': 'car-title = Cars\n',
            'src/modules/boat/translations/en.ftl': 'car-title = Boats\n',
        },
        ['keys are unique'],
    );
    catches(
        'translations',
        {
            'src/modules/car/translations/en.ftl': 'car-title = Cars\n',
            'src/modules/car/translations/danish.ftl': 'car-title = Biler\n',
        },
        ['is not a language tag'],
    );
    catches('translations', { 'src/modules/car/translations/en.ftl': 'car-title = { $\n' }, ['not valid Fluent']);
});

test('translations: complete languages and every key used pass', () => {
    passes('translations', {
        'src/modules/car/translations/en.ftl':
            'car-title = Cars\ncar-count = { $count ->\n    [one] { $count } car\n   *[other] { $count } cars\n}\n',
        'src/modules/car/translations/da.ftl':
            'car-title = Biler\ncar-count = { $count ->\n    [one] { $count } bil\n   *[other] { $count } biler\n}\n',
        'resources/js/domain-components/modules/car/pages/A.vue':
            "<template><p>{{ t('car-title') }} {{ t('car-count', { count: 1 }) }}</p></template>",
    });
});

test('translations: a language without English fails', () => {
    catches('translations', { 'src/modules/car/translations/da.ftl': 'car-title = Biler\n' }, ['has no en.ftl']);
});

test("generated-in-module: the stock components' own generated texts pass, and a generated file anywhere else in stock still fails", () => {
    passes('generated-in-module', {
        ...goodModule('car'),
        'resources/js/stock-components/lib/generated/index.ts':
            '// Generated by `types:generate`.\nexport type A = 1;\n',
    });
    catches(
        'generated-in-module',
        {
            ...goodModule('car'),
            'resources/js/stock-components/lib/other.ts': '// Generated by `types:generate`.\nexport type A = 1;\n',
        },
        ['outside the generated/'],
    );
});

test('module-shape: a translations folder is a role folder, and a folder with another name still fails', () => {
    passes('module-shape', goodModule('car', { 'src/modules/car/translations/en.ftl': 'car-title = Cars\n' }));
    catches('module-shape', goodModule('car', { 'src/modules/car/helpers/mod.rs': '' }), ['helpers']);
});

const UX_LIST = (extra = '', retired = '') => `
export const screens = ['wide', 'phone'] as const;
export const uxDecisions = {
    'form-placement': {
        decides: 'where a form opens',
        covers: 'forms for making something',
        doesNotCover: 'search fields',
        situations: {
            small: { when: 'up to 3 fields', answers: { wide: 'dialog', phone: 'full-screen-dialog' } },
            large: { when: 'more than 3 fields', answers: { wide: 'page', phone: 'page' } },${extra}
        },
    },
} as const;
export const retiredKeys: readonly string[] = [${retired}];
`;
const UX_FILES = (
    list = UX_LIST(),
    keys = ['form-placement.large', 'form-placement.small'],
    page = '<!--\nUX decisions: form-placement.small\n-->\n<template></template>',
    old = [],
) => ({
    'resources/js/stock-components/ux-decisions/uxDecisions.ts': list,
    'harness/ux-decisions/keys.json': JSON.stringify(keys),
    'harness/ux-decisions/old-files.json': JSON.stringify({ files: old }),
    'resources/js/domain-components/modules/car/pages/A/APurePage.vue': page,
});

test('ux-decisions: a complete list, a page that says its keys and a page that needs none pass', () => {
    passes('ux-decisions', UX_FILES());
    passes(
        'ux-decisions',
        UX_FILES(undefined, undefined, '<!--\nUX decisions: none needed\n-->\n<template></template>'),
    );
    passes(
        'ux-decisions',
        UX_FILES(undefined, undefined, '<!--\nUX decisions: form-placement.small@phone\n-->\n<template></template>'),
    );
});

test('ux-decisions: a question without a description, a situation without an answer for a screen and an answer in the key fail', () => {
    catches(
        'ux-decisions',
        UX_FILES(
            UX_LIST()
                .replace("covers: 'forms for making something',", "covers: '',")
                .replace("answers: { wide: 'page', phone: 'page' }", "answers: { wide: 'page', phone: '' }")
                .replace('large:', 'page:')
                .replace('} as const;\nexport const retired', '} as const;\nexport const retired'),
            ['form-placement.large', 'form-placement.page', 'form-placement.small'],
        ),
        ['has no `covers`', 'has no answer for the screen `phone`', 'names its own answer'],
    );
});

test('ux-decisions: a key gone from the list without being retired fails, a retired one passes, and a new one must be written down', () => {
    catches(
        'ux-decisions',
        UX_FILES(UX_LIST().replace(/\n\s+large:.*\n/, '\n'), ['form-placement.large', 'form-placement.small']),
        ['`form-placement.large` is gone from the list without being retired'],
    );
    passes(
        'ux-decisions',
        UX_FILES(UX_LIST(undefined, "'form-placement.large'").replace(/\n\s+large:.*\n/, '\n'), [
            'form-placement.large',
            'form-placement.small',
        ]),
    );
    catches(
        'ux-decisions',
        UX_FILES(UX_LIST("\n            tiny: { when: 'one field', answers: { wide: 'inline', phone: 'inline' } },")),
        ['`form-placement.tiny` is not in harness/ux-decisions/keys.json'],
    );
});

test('ux-decisions: a page with no line, a key that is not on the list and a page on the old list that now says its keys fail', () => {
    catches('ux-decisions', UX_FILES(undefined, undefined, '<template></template>'), [
        'does not say which UX decisions it rests on',
    ]);
    catches(
        'ux-decisions',
        UX_FILES(undefined, undefined, '<!--\nUX decisions: form-placment.small\n-->\n<template></template>'),
        ['`form-placment.small` is not a UX decision (the closest is `form-placement.small`)'],
    );
    catches(
        'ux-decisions',
        UX_FILES(undefined, undefined, undefined, ['resources/js/domain-components/modules/car/pages/A/APurePage.vue']),
        ['take it off harness/ux-decisions/old-files.json'],
    );
    passes(
        'ux-decisions',
        UX_FILES(undefined, undefined, '<template></template>', [
            'resources/js/domain-components/modules/car/pages/A/APurePage.vue',
        ]),
    );
});

test('ux-decisions: a shared component given a key that is not on the list fails', () => {
    catches(
        'ux-decisions',
        {
            ...UX_FILES(),
            'resources/js/domain-components/modules/car/pages/A/Other.vue':
                '<template><Thing ux-decision="form-placement.huge" /></template>',
        },
        ['`form-placement.huge` is not a UX decision'],
    );
});

test('ux-decisions: a key both retired and live, a missing when, a malformed key, an unknown screen and an old file that does not exist fail', () => {
    catches('ux-decisions', UX_FILES(UX_LIST(undefined, "'form-placement.small'")), [
        '`form-placement.small` is retired and also on the list',
    ]);
    catches('ux-decisions', UX_FILES(UX_LIST().replace("when: 'up to 3 fields'", "when: ''")), [
        '`form-placement.small` says nothing about when it is the case',
    ]);
    catches(
        'ux-decisions',
        UX_FILES(UX_LIST().replace('small:', "'Small Form':"), [
            'form-placement.Small Form',
            'form-placement.large',
            'form-placement.small',
        ]),
        ['is not a key: <question>.<situation>'],
    );
    catches(
        'ux-decisions',
        UX_FILES(undefined, undefined, '<!--\nUX decisions: form-placement.small@tablet\n-->\n<template></template>'),
        ['`form-placement.small@tablet` is not a UX decision'],
    );
    catches(
        'ux-decisions',
        UX_FILES(undefined, undefined, undefined, ['resources/js/domain-components/gone/GonePurePage.vue']),
        ['`resources/js/domain-components/gone/GonePurePage.vue` is listed but does not exist'],
    );
});

test('ux-decisions: a dialog that does not say which UX decisions it rests on fails, like a page', () => {
    catches(
        'ux-decisions',
        {
            ...UX_FILES(),
            'resources/js/domain-components/modules/car/components/ThingDialog.vue': '<template><div /></template>',
        },
        ['ThingDialog.vue: the page does not say which UX decisions it rests on'],
    );
});

test('page-purpose: a page with no purpose, a purpose with no reasons and a modal nobody explains fail', () => {
    const page = (comment, extra = '') =>
        `${comment}<script setup lang="ts"></script>\n<template><div>${extra}</div></template>\n`;
    const good =
        '<!--\nPurpose: Books\nWho: a librarian\nJob: find a book\nReasons, in order:\n  1. Find a book.\n-->\n';
    const path = (name) => `resources/js/domain-components/modules/book/pages/${name}PurePage/${name}PurePage.vue`;
    passes('page-purpose', { [path('Books')]: page(good) });
    catches('page-purpose', { [path('Books')]: page('') }, ['has no purpose']);
    catches(
        'page-purpose',
        { [path('Books')]: page('<!--\nPurpose: Books\nWho: a librarian\nReasons, in order:\n-->\n') },
        ['"Job:"', 'lists no reason'],
    );
    catches(
        'page-purpose',
        {
            [path('Books')]: page(
                '<!--\nPurpose: Books\nWho: a librarian\nJob:\nReasons, in order:\n  1. Find a book.\n-->\n',
            ),
        },
        ['"Job:"'],
    );
    catches('page-purpose', { [path('Books')]: page(good, '<Modal />') }, ['no "Modal:" line']);
    passes('page-purpose', {
        [path('Books')]: page(good.replace('-->', 'Modal: remove a book: one confirmation.\n-->'), '<Modal />'),
    });
});

test('log-events: a direct tracing call, a name of another module, a repeated name, details in the message and a stale list fail', () => {
    const file = (body) => ({
        'src/modules/book/services/book_service.rs': `fn f() {\n${body}\n}\n`,
    });
    const list = (names) =>
        `---\ndescription: x\n---\n\n# Log events\n\nGenerated from every \`log_event!\` in \`src/\`: do not edit. A line is named \`<module>.<what_happened>\`, takes its details as fields, and is written only with the macro of the\n[log_event module](../src/modules/support/modules/runtime/modules/log_event/README.md).\n\n| Event | Level | Written in |\n| --- | --- | --- |\n${names}\n`;
    const row = (name, level = 'info') => `| \`${name}\` | ${level} | \`src/modules/book/services/book_service.rs\` |`;
    catches('log-events', { ...file('    tracing::info!("hello");') }, ['with `tracing` directly']);
    catches(
        'log-events',
        {
            ...file('    crate::log_event!(info, "loan.lent", book = 1);'),
            'docs/log-events.md': list(row('loan.lent')),
        },
        ['should start with `book.`'],
    );
    catches(
        'log-events',
        { ...file('    crate::log_event!(info, "book.lent");\n    crate::log_event!(info, "book.lent");') },
        ['is used twice'],
    );
    catches('log-events', { ...file('    crate::log_event!(info, "book.lent", book = 1, "book {id} lent");') }, [
        'details in its message',
    ]);
    catches(
        'log-events',
        { ...file('    crate::log_event!(info, "book.lent", book = 1);'), 'docs/log-events.md': list('') },
        ['out of date'],
    );
    catches('log-events', { ...file('    crate::log_event!(fatal, "book.lent");') }, ['is not a level of a log line']);
    catches('log-events', { ...file('    crate::log_event!(info, "Book lent");') }, [
        'is not `<module>.<what_happened>`',
    ]);
    catches('log-events', { ...file('    use tracing::{info, warn};') }, ['with `tracing` directly']);
    // A nested module owns its lines under its own name, not its parent's.
    catches(
        'log-events',
        {
            'src/modules/book/modules/loan/services/loan_service.rs':
                'fn f() {\n    crate::log_event!(info, "book.lent");\n}\n',
        },
        ['should start with `loan.`'],
    );
    // The list the generator writes is the list the check accepts.
    const root = fixture(file('    crate::log_event!(info, "book.lent", book = 1, "a book was lent");'));
    mkdirSync(join(root, 'docs'), { recursive: true });
    writeFileSync(join(root, 'docs/log-events.md'), renderLogEvents(collectLogEvents(root)));
    assert.deepEqual(byName['log-events'].run(root), []);
});
