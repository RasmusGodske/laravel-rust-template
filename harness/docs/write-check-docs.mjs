#!/usr/bin/env node
/** Writes harness/docs/checks/<name>.md for every check from its meta and the `WHY` notes below. Run after adding a check. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checks } from '../checks/index.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const WHY = JSON.parse(
    (await import('node:fs')).readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'why.json'), 'utf8'),
);

mkdirSync(join(ROOT, 'harness/docs/checks'), { recursive: true });
for (const { meta } of checks) {
    const why = WHY[meta.name];
    if (!why) throw new Error(`harness/docs/why.json has no entry for ${meta.name}`);
    const text = `---
description: ${JSON.stringify(`The ${meta.name} check (${meta.rule}): ${meta.summary}.`)}
---

# ${meta.name} (${meta.rule})

**The build fails when:** ${meta.summary}.

## Why

${why}

## How to fix

${meta.fix}.

## Where it lives

\`harness/checks/${meta.name}.mjs\`. Its test, \`harness/checks/checks.test.mjs\`, holds a fixture that breaks the rule and shows this check catching it.
Run it alone with \`node harness/checks/run.mjs ${meta.name}\`.
`;
    writeFileSync(join(ROOT, `harness/docs/checks/${meta.name}.md`), text);
}
console.log(`Wrote ${checks.length} check docs.`);
