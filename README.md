# App template

A starting point for web apps on Laravel for Rust and Vue, built to be changed mostly by agents.
It is opinionated about structure, security, access and activity, and it ships the checks, tests
and CI that make shortcuts fail.

Start with one command, in the dev container: `dev:start` installs, migrates, seeds and runs
the app, and prints the URL and the dev login.

## Where to read next

- [AGENTS.md](AGENTS.md): the commands, and where the rules live.
- [Modules](docs/modules.md): how code is laid out, one folder per module.
- [Module layout](docs/module-layout.md): the role folders inside a module, the services, the routes tree and what the checks enforce.
- [Checks](docs/checks.md): every check that fails the build, and how to fix it.
- [Design principles](docs/design-principles.md): how the template stands on each rule of the principles package.
- [How a change is reviewed](REVIEW.md): the lenses and `npm run review:run`.
- [Observability](docs/observability.md), [deploy](docs/deploy.md) and [versioning](docs/versioning.md): how a build gets its version and where the running app reports it.
- [Dev environment](docs/dev-environment.md): the container, `dev:start`, hot reload, the agent's browser and the smoke test.
- [Browser tests](tests/browser/docs/README.md): page objects, the smoke test every page has, and user flows.
- [Framework gaps](docs/framework-gaps.md): what Laravel for Rust could not do, and the workarounds.
- The sample module, [Car](src/modules/car/README.md), shows a module end to end.

## Recipes and staying current

The template is a starting point, not a framework: a project keeps nothing of it that it does not want. Optional extras (more
sign-in methods, later multi-tenancy and the mobile shell) are **recipes** in [`recipes/`](recipes/README.md), each with its own version
and tests, so the base stays small. The template has a semantic version and a [changelog](CHANGELOG.md); a project records where it
came from in `template-origin.json`. **Updating to a newer template, or adding a recipe, is always a person's decision.** To do it,
open Claude Code in the project and ask: the skill `template-recipes` lists the recipes, applies one or more, and catches the project
up (`just recipes`, `just catch-up`). [`recipes/README.md`](recipes/README.md) explains how recipes work and how to write one.

## License

MIT, see [LICENSE](LICENSE).
