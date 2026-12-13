#!/usr/bin/env node
// Fails when the release binary holds code of a `testing` module, `support/development` or the dev seed.
// Reads the output of `nm` for the binary on stdin: `nm app-binary | node harness/ci/no-dev-tools-in-binary.mjs`.
// Rust symbols carry the module path (v0 mangling: a length before each name), so a function of those modules shows as
// `...3app7modules7support7modules7testing...` (also a domain's `testing` module) or `...11development...`; the seed is `3app7seeders`.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DEV_MODULES = /3app7modules(?:\d+[a-z_]+?)*?(?:7testing|11development)(?![a-z_])|3app7seeders(?![a-z_])/;

/** The symbol lines that belong to a module that must stay out of the release binary. */
export function devToolSymbols(nmOutput) {
    return nmOutput.split('\n').filter((line) => DEV_MODULES.test(line));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const symbols = readFileSync(0, 'utf8');
    // A stripped binary has no names to read: passing on it would prove nothing.
    if (!/3app7modules/.test(symbols)) {
        console.error(
            'The binary has no symbols of the app (stripped?): build it with `cargo build --release --no-default-features` and read that.',
        );
        process.exit(1);
    }
    const found = devToolSymbols(symbols);
    if (found.length > 0) {
        console.error(
            `The release binary holds ${found.length} symbols of a testing module or support/development, for example:`,
        );
        for (const line of found.slice(0, 5)) console.error(`  ${line.trim().slice(0, 200)}`);
        console.error(
            'Build the release without the `dev-tools` feature (cargo build --release --no-default-features) and keep that code behind it.',
        );
        process.exit(1);
    }
    console.log('The release binary holds no testing-module or support/development code.');
}
