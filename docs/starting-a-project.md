---
description: "The first day of a project made from the template: rename the sample to the project's own first thing with one command, add a page with everything it needs with another, and what is left by hand."
---

# Starting a project

The template ships one sample, the cars (`src/modules/car`, a list, a form, a page, an API, a phone list, a tool set for agents, a seed), so that every rule has an example. The first job of
a project is to turn it into its own first thing.

## Rename the sample

```sh
npm run rename-sample -- invoice                       # or: "knowledge base"; the plural is guessed in English
npm run rename-sample -- person --plural people        # an irregular plural
npm run rename-sample -- invoice --da faktura --da-plural fakturaer --icon Receipt
npm run rename-sample -- invoice --dry-run             # says how many files, changes nothing
```

It renames the module and every folder and file of it (`src/modules/car`, `CarIndexPurePage`, `create_cars_table`), and in the text of every file each identifier in its own
style (`CarRow`, `car_id`, `carIndex`, `CAR_SUBJECT`, `/app/cars`, `car-index-cars`), and each sentence in words ("Create car", "Every car in the fleet", with `a`/`an` right). It does
not touch the history (`CHANGELOG.md`), the checks' own fixtures (`harness/`), the generic component library (`resources/js/stock-components`), lock files or generated files. Where
the tools are (the devcontainer) it then formats, regenerates the TypeScript and the log-event list and rewrites the compile-fail messages.

What is left for you, and the command says so:

1. **The sample's fields** (`make`, `model_year`) are the sample's. Change them in the model, the migration, the input, the forms, the tests and the seed (`src/modules/<name>/README.md` lists every place).
2. **The Danish words** for the sample (`bil`, `biler`) are replaced only when you give `--da` and `--da-plural`; otherwise the command lists the lines.
3. **`npm run dev:reset`**, because the database has the old table, and then `npm run qa`.
4. Read the diff for a sentence that reads oddly; the words of a sample written for cars ("in the fleet") are not always the words of yours.

The rename is meant to be run once, first, before anything of the project's own is written; it is not a refactoring tool for a module that has grown.

## Add a page

```sh
npm run new-page -- car summary                       # /app/summary, in the module `car`
npm run new-page -- identity/user "monthly report" --path reports --da "Månedsrapport"
npm run new-page -- car summary --dry-run             # lists the files, writes nothing
```

A page of a module costs a day of finding out what it needs: a handler, a data view and its view data, a route in the app's route tree, translations in both languages, a pure page with its
fixtures and its test, a connected twin, a browser test (a page object and the smoke test every page has) and a test that it opens. The command writes all of them, empty but valid: the
page opens, says what it is for (a purpose comment and an empty state that says what to do) and every check and test passes on it. It is mounted at `/app/<name in kebab case>`, or at
`--path`; `<module>` is where it lives (`car`, `identity/user`), and must have web handlers already (`handlers/web/mod.rs`), as the sample module has.

What is left for you, and the command says so: write the purpose and the reasons, ask the on-behalf services in the data view and give the view data its fields (then `npm run types:generate`),
link the page from where a person finds it, and name the UX decisions it rests on instead of `empty-display.nothing-yet`.
