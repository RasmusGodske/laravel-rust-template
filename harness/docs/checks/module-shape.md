---
description: "The module-shape check (R1): every module, nested ones too, is a folder with a README, role folders from the closed list with their file-name suffixes, one public type per file (a module with an authorization service has one `data/<module>_refusal_reason.rs`), plain `pub` only where `public/` names the item, and other modules import only its root or `public`."
---

# module-shape (R1)

**The build fails when:** every module, nested ones too, is a folder with a README, role folders from the closed list with their file-name suffixes, one public type per file (a module with an authorization service has one `data/<module>_refusal_reason.rs`), plain `pub` only where `public/` names the item, and other modules import only its root or `public`.

## Why

A module is a deep module: a small public surface over private internals, and every module, nested or not, looks the same. The README says what the module is for and what it depends on, so an agent can read one file instead of the whole folder. Role folders with a suffix on every file mean a name tells where a file is and what it does; one public type per file means a type is found by its file name; plain `pub` only where `public/` names the item means the surface of a module is one folder to read, and other modules cannot grow to depend on internals. Junk-drawer folders (`utils`, `helpers`) and names like `_manager` or `_helper` are where unrelated code goes to hide.

## How to fix

give the module a README.md (description, level, depends_on) and a mod.rs; put each file in the role folder its job names (docs/module-layout.md), name it with the folder`s suffix, give it the one type or handler its name says, keep items `pub(in crate::modules::<path>)` unless `public/` names them, and import other modules only through their root or `public`.

## Where it lives

`harness/checks/module-shape.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs module-shape`.
