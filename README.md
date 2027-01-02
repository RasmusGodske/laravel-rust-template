# App template

A starting point for web apps on Laravel for Rust and Vue, built to be changed mostly by agents.
It is opinionated about structure, security, access and activity, and it ships the checks, tests
and CI that make shortcuts fail.

Start with one command, in the dev container: `dev:start` installs, migrates, seeds and runs
the app, and prints the URL and the dev login. Without VS Code, the dev container is started with
`devcontainer up --workspace-folder .` (see [Dev environment](docs/dev-environment.md)).

## Where to read next

- [AGENTS.md](AGENTS.md): the commands, and where the rules live.
- [Modules](docs/modules.md): how code is laid out, one folder per module.
- [Module layout](docs/module-layout.md): the role folders inside a module, the services, the routes tree and what the checks enforce.
- [UX decisions](docs/ux-decisions.md): the list of choices about what a person sees and does that every page follows, and how to change it.
- [Checks](docs/checks.md): every check that fails the build, and how to fix it.
- [Translations](docs/translations.md): the app's own text in several languages, one Fluent file per module and language, and layout that follows the reading direction.
- [Design principles](docs/design-principles.md): how the template stands on each rule of the principles package.
- [How a change is reviewed](REVIEW.md): the lenses and `npm run review:run`.
- [Secrets](docs/secrets.md): the list of every secret and setup value, and what keeps it true.
- [Errors](docs/errors.md): where errors go, who is told, the outside check and the scheduled jobs, decided.
- [Observability](docs/observability.md), [deploy](docs/deploy.md) and [versioning](docs/versioning.md): how a build gets its version and where the running app reports it.
- [Personal data](docs/personal-data.md) (with the [deletion plan](docs/deletion-plan.md) and the [export plan](docs/export-plan.md)) and [protected data](docs/protected-data.md): what is kept about people and why, and how hashed and encrypted values and their key are handled.
- [Dev environment](docs/dev-environment.md): the container, `dev:start`, hot reload, the agent's browser and the smoke test.
- [Browser tests](tests/browser/docs/README.md): page objects, the smoke test every page has, and user flows.
- [Framework gaps](docs/framework-gaps.md): what Laravel for Rust could not do, and the workarounds.
- The sample module, [Car](src/modules/car/README.md), shows a module end to end.
- [Starting a project](docs/starting-a-project.md): `npm run rename-sample` turns the sample into the project's first thing; `npm run new-page` adds a page with everything it needs.

## Setting up a new repository

A repository made from the template needs a one-time setup by an administrator: auto-merge, a ruleset on the default branch (the checks it
requires are written in [`.github/repository-settings.json`](.github/repository-settings.json) and kept in step with the workflows by a check),
Renovate, the review token and the first release. With your own `gh` login, no clone needed (it checks each step first, skips what is
already right, waits for what you do elsewhere, and can be run again after stopping):

```sh
gh api repos/<owner>/<repo>/contents/scripts/setup-repository.sh -H "Accept: application/vnd.github.raw" | bash -s -- <owner>/<repo>
```

It is safe to run twice. Open Claude Code in the project and ask for the skill `first-time-setup` to be walked through the rest.

## Recipes and staying current

The template is a starting point, not a framework: a project keeps nothing of it that it does not want. Optional extras (more
sign-in methods, later multi-tenancy and the mobile shell) are **recipes** in [`recipes/`](recipes/README.md), each with its own version
and tests, so the base stays small. The template has a semantic version and a [changelog](CHANGELOG.md); a project records where it
came from in `template-origin.json`. **Updating to a newer template, or adding a recipe, is always a person's decision.** To do it,
open Claude Code in the project and ask: the skill `template-recipes` lists the recipes, applies one or more, and catches the project
up (`just recipes`, `just catch-up`). [`recipes/README.md`](recipes/README.md) explains how recipes work and how to write one.

## License

MIT, see [LICENSE](LICENSE).
