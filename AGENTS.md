# Agent guide

Read [README.md](README.md) first. The rules live in [docs/modules.md](docs/modules.md) and
[docs/checks.md](docs/checks.md); read the page of any check that fails.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev:start` | Starts everything: `.env`, dependencies, migrations, seed data, the app. Prints the URL and the dev login. |
| `npm run dev:stop`, `npm run dev:status` | Stop it, or say what is running. |
| `npm run qa` | Runs every check. CI runs the same command. Run it before you push. |
| `npm run types:generate` | Writes the TypeScript for each module from the Rust types and routes. Commit the result. |
| `cargo test` | Rust tests. They use SQLite; CI also runs them on Postgres. |
| `npm run test:component` | Vitest component tests. |
| `npm run screenshot -- /app/cars out.png` | Opens a page in the headless browser as the dev admin and saves a screenshot (and prints the page text). |
| `npm run screenshot -- /app/cars out.png --phone` | The same on a phone (390 wide). |
| `npm run screenshots` | Renders every page, on a desktop and on a phone, into `storage/screenshots/` with an `README.md`, as the dev admin. Pages that fail or raise a JavaScript error are listed. |
| `npm run rename-sample -- <name> [--plural <p>] [--da <s> --da-plural <p>] [--icon <Lucide>]` | Renames the sample (the cars) to the project's own first thing, everywhere: the module, its files, types, table, routes, translations, tests, seed and docs; then formats and regenerates. Do this first in a new project. See [Starting a project](docs/starting-a-project.md). |
| `npm run new-page -- <module> <name> [--path <address>] [--da <Titel>]` | Adds a page with everything it needs, empty but valid: handler, data view, view data, route, translations in both languages, pure page with fixtures and test, connected twin, browser test and a test that it opens. See [Starting a project](docs/starting-a-project.md). |
| `npm run dev:reset` | Empties the dev database and seeds it again: the same believable data (a dozen people, service accounts, twenty cars and their activity) every time. |
| `npm run review:run -- --base origin/main` | The AI review of your branch, one small reviewer per lens. See [REVIEW.md](REVIEW.md). |
| `npm run test:browser` | Browser tests against a server and a database of their own (not the instance you look at; `qa` runs them): each page's tests under `tests/modules/<module>/browser/pages/<Page>/`, user flows under `tests/browser/`. CI runs them against the built image (`npm run test:browser:built`). |
| `npm run smoke:agent` | The agent smoke test: a fresh container, `dev:start`, and a headless agent adds a colour field to Car. On demand, not on every pull request. |

## Good to know

- `npm run qa` takes a while on a cold build: run it in the background. `npm run format` fixes Prettier; `cargo fmt` fixes Rust.
- After a new migration run `cargo run -- migrate` (or `dev:start` again); the dev server restarts by itself but the seed does not re-run.
- The sample module's README ([Car](src/modules/car/README.md)) lists every place a new field goes.

## Skills

Framework skills for Laravel for Rust are in `.agents/skills/` (`.claude/skills` points there, for Claude Code). Load `inertia-frontend` before touching `resources/js/`. Load `first-time-setup` for a repository that is new (settings, Renovate, the review token, the first release). Load `template-recipes` only when asked to add a recipe or to catch the project up to a newer template.

## Rules in one breath

- Code lives in modules under `src/modules/`; read a module's README before you change it.
- Handlers validate, take the `Actor`, and call one on-behalf service. Nothing else.
- Send view structs to the frontend, never a model.
- Pure pages and components make no requests; the connected twin does.
- A list page is an `IndexFrame` (an icon, the name, one line that says what it is, the action at the top right, a table panel with search and the count), as the cars list is; no button takes the person back (the trail is the way back). Look at a page's picture (`npm run screenshot`) before calling it done.
- A choice that more than one page will face (where a form opens, how an empty list reads, what is asked before something goes, how an outcome is shown, what making something is called) is on the list of UX decisions: a page names the keys it rests on in a `UX decisions:` line beside its purpose and does what the answers say; change an answer in the list, never in a page. See [UX decisions](docs/ux-decisions.md).
- A log line is written with `log_event!(level, "<module>.<what_happened>", field = value)`, never with `tracing` directly; run `npm run log-events:generate` after adding one. See [log_event](src/modules/support/modules/runtime/modules/log_event/README.md).
- Never edit generated files. Never add a suppression without a reason.
- Text a person reads goes in `translations/*.ftl` (every language, same run) and is used through `t('<key>')`, never written in a page or a handler; layout uses `ms-`/`me-`/`start-`/`end-`, never left and right. See [translations](docs/translations.md).

Design principles for any change: the `design-principles` plugin of `RasmusGodske/design-principles`.
