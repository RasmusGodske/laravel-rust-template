---
description: The dev container, the one command that starts everything, hot reload, the browser an agent uses, and the agent smoke test.
---

# Dev environment

One container holds everything the project and its CI use: Rust (pinned in `rust-toolchain.toml`), Node, Postgres, a
headless Chromium with Playwright, the Laravel CLI, `gh`, `cargo-nextest`, `cargo-deny`, `gitleaks`, `sccache`
and `mold`. The same `.devcontainer/` serves VS Code, a Coder workspace and an agent: nobody installs anything.

- `npm run dev:start` creates `.env` from defaults, installs dependencies, starts Postgres (a cluster of its own in your home
  folder), migrates, seeds the dev data, and starts the server, the queue worker, the scheduler and Vite. It prints the URL and the dev login.
  `dev:stop` and `dev:status` sit beside it.
- **Hot reload.** Editing a Vue page updates the open browser at once (Vite, through Inertia: the page keeps its state).
  Editing Rust rebuilds and restarts the server by itself (nodemon). Generated types are the exception: after a change to a
  page struct or a route, run `npm run types:generate`, then commit.
- **From another machine.** The dev mode loads its scripts from `http://localhost:5173` (Vite's `server.origin`), so a browser can open the app only
  where ports 8000 and 5173 are forwarded to it: through a workspace's address (`https://8000--...`) the page is blank. `npm run dev:built` serves the
  built frontend instead (no Vite, no hot reload, no second port) and sets `TRUSTED_PROXIES=*` so the app answers with the https address the proxy
  received; the app then opens at the workspace address and at `http://localhost:8000` alike (`-- --app-url https://8000--<workspace>` also sets `APP_URL`).
  `DEV_BUILT=1 npm run dev:start` starts that way; a plain `dev:start` brings Vite back. `TRUSTED_PROXIES` (`*` or networks) is the setting; leave it
  empty anywhere a client can reach the server directly.
- **The dev container without VS Code.** On a machine that has Docker and no editor (a Coder root VM, a server), install the CLI once with
  `npm install -g @devcontainers/cli`, then `devcontainer up --workspace-folder .` builds the image (about 9 minutes the first time) and starts the container, and
  `devcontainer exec --workspace-folder . npm run dev:start` runs the one command in it. `devcontainer up` publishes no ports: reach the app from the
  machine itself with `docker exec`, or from outside with `npm run dev:built` behind the machine's address (above). A volume of cargo's registry or of sccache
  that was made owned by root is made writable by the user when the container is created (`postCreateCommand`).
- **A browser for the agent.** `npm run screenshot -- /app/cars out.png` signs in as the dev admin, opens the page in headless
  Chromium, saves the screenshot and prints the page's text, so an agent can see its own work. `npm run screenshots` does the same for every page, on a desktop and on a phone, into
  `storage/screenshots/`, for review (its list of pages is `harness/dev/screenshot-pages.mjs`; a test fails when a page has no entry).
- **Believable data.** The dev seed (`database/seeders`) fills a fresh database with a small organisation, drawing names and numbers from the
  repeatable generator of [support/development/fake_data](../src/modules/support/modules/development/modules/fake_data/README.md), so every page has
  something to show. It exists only with the `dev-tools` feature, which the shipped image leaves out. `npm run dev:reset` empties the database and seeds it again.
- **Fast Rust builds.** `mold` links, dev builds keep line numbers only, `sccache` shares the compile cache, CI caches
  `target/` and the registry, and tests run with `cargo-nextest`. Splitting modules into crates is left for later, only if builds stay slow.

## The agent smoke test

`npm run smoke:agent` builds the container from a fresh clone, runs `dev:start`, and starts a headless coding agent with a
small task (`harness/smoke/task.txt`: add a colour field to Car). It passes when the agent finishes with `qa` green and a
screenshot of the changed page, having installed nothing. It needs agent credentials in the environment and costs real
money, so it runs on demand, not on every pull request.
