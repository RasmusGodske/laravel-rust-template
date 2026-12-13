#!/usr/bin/env node
/** Runs the structural checks: `node harness/checks/run.mjs [check-name ...] [--root <dir>]`. Fails when one does. */
import { resolve } from 'node:path';
import { format } from '../lib/problems.mjs';
import { checks } from './index.mjs';

const args = process.argv.slice(2);
const rootIndex = args.indexOf('--root');
const root = resolve(rootIndex >= 0 ? args[rootIndex + 1] : process.cwd());
const names = args.filter((arg, index) => !arg.startsWith('--') && (rootIndex < 0 || index !== rootIndex + 1));
let failed = 0;
for (const check of checks) {
    if (names.length > 0 && !names.includes(check.meta.name)) continue;
    const problems = check.run(root);
    if (problems.length > 0) {
        failed += 1;
        console.error(format(check.meta, problems));
    }
}
if (failed > 0) {
    console.error(`\n${failed} check(s) failed.`);
    process.exit(1);
}
console.log('All structural checks passed.');
