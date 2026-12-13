---
description: "The mcp-tools-mounted check (R13): every tool file in a module`s `handlers/mcp/` is in the tool set its `mod.rs` builds (`add_tools`), that tool set is mounted by name in `src/routes/mcp`, and a tool is one call to an on-behalf service."
---

# mcp-tools-mounted (R13)

**The build fails when:** every tool file in a module`s `handlers/mcp/` is in the tool set its `mod.rs` builds (`add_tools`), that tool set is mounted by name in `src/routes/mcp`, and a tool is one call to an on-behalf service.

## Why

A tool nobody mounts is code that looks live and is not. Each module's tool set is one file, mounted by hand in the routes tree like any route, so reading one folder shows what a client can do, and a tool that is one call to the on-behalf service gets access and activity for free.

## How to fix

declare the tool in `handlers/mcp/mod.rs` and add it to the tool set; mount the set in `src/routes/mcp` through `<module>::public::handlers::mcp`; make the tool call the module`s on-behalf service and nothing else.

## Where it lives

`harness/checks/mcp-tools-mounted.mjs`. Its test, `harness/checks/checks.test.mjs`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with `node harness/checks/run.mjs mcp-tools-mounted`.
