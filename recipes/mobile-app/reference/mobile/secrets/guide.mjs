#!/usr/bin/env node
// The guided form: walks each sign-up and setup step of the mobile app, and when you have a value, stores it in
// Bitwarden Secrets Manager with the right name and notes. See recipes/mobile-app/human-steps.md for the steps themselves.
//
//   npm run secrets:guide                  the walk-through
//   npm run secrets:guide -- --check       which secrets are missing (names only; exit 1 when a required one is)
//   options: --variant staging   --platform android|ios|server   --project <bitwarden project id>   --app <app.json>
//
// It needs the Bitwarden Secrets Manager CLI, `bws` (BWS_BIN names another binary). It signs in with the BREAK-GLASS machine
// account (read and write), whose access token you paste when asked: it is held in memory, handed to `bws` through its
// environment, and never written anywhere. Never the CI account's token: that one can only read.
//
// What it never does: print a value, read one back, or put one in a log. To tell whether a secret exists it parses the output
// of `bws secret list` for each secret's name and id only, and drops the rest. One honest limit: `bws secret create` takes the
// value as a command-line argument, so it is visible in the process list of this machine for the instant that command runs.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { environmentOf, loadApp, loadCatalogue, noteFor, secretName } from './names.mjs';

export const INSTALL_HINT =
    'The Bitwarden Secrets Manager CLI (`bws`) is not installed. Install it from https://bitwarden.com/help/secrets-manager-cli/ ' +
    '(a single binary; `brew install bws` on a Mac, or download the zip for your system from the bitwarden/sdk-sm releases), then run this again.';

/** The value of a secret as it is stored: text is trimmed of its final newline, a file is read, a base64 file is encoded. */
export function readValue(entry, answer) {
    if (entry.kind === 'text') return answer.replace(/[\r\n]+$/, '');
    if (!existsSync(answer) || !statSync(answer).isFile()) throw new Error(`there is no file at ${answer}`);
    const bytes = readFileSync(answer);
    if (bytes.length === 0) throw new Error(`the file ${answer} is empty`);
    return entry.kind === 'base64-file' ? bytes.toString('base64') : bytes.toString('utf8');
}

function redact(text, values) {
    let result = String(text ?? '');
    for (const value of values) if (value) result = result.split(value).join('[hidden]');
    return result;
}

export async function main({
    argv = process.argv.slice(2),
    env = process.env,
    stdin = process.stdin,
    stdout = process.stdout,
    stderr = process.stderr,
} = {}) {
    const flag = (name) => {
        const at = argv.indexOf(name);
        return at >= 0 ? argv[at + 1] : undefined;
    };
    const check = argv.includes('--check');
    const variant = flag('--variant') ?? env.APP_VARIANT ?? 'production';
    const platform = flag('--platform') ?? 'all';
    const bws = env.BWS_BIN || 'bws';
    const out = (text = '') => stdout.write(`${text}\n`);

    const probe = spawnSync(bws, ['--version'], { encoding: 'utf8' });
    if (probe.error) {
        stderr.write(`${INSTALL_HINT}\n`);
        return 1;
    }

    const app = loadApp(flag('--app'));
    const catalogue = loadCatalogue();
    const wanted = (entry) => platform === 'all' || entry.platforms.includes(platform);
    const secrets = catalogue.secrets.filter(wanted);

    // One line queue over stdin, so piped input and a terminal behave the same.
    let muted = false;
    const sink = new Writable({
        write(chunk, _encoding, done) {
            if (!muted) stdout.write(chunk);
            done();
        },
    });
    const lines = createInterface({ input: stdin, output: sink, terminal: Boolean(stdin.isTTY) });
    const queue = [];
    const waiting = [];
    let closed = false;
    lines.on('line', (line) => (waiting.length ? waiting.shift()(line) : queue.push(line)));
    lines.on('close', () => {
        closed = true;
        while (waiting.length) waiting.shift()(null);
    });
    const nextLine = () =>
        queue.length
            ? Promise.resolve(queue.shift())
            : closed
              ? Promise.resolve(null)
              : new Promise((resolve) => waiting.push(resolve));
    const ask = async (question, { hidden = false } = {}) => {
        stdout.write(question);
        muted = hidden;
        const line = await nextLine();
        muted = false;
        if (hidden && stdin.isTTY) stdout.write('\n');
        return line;
    };

    try {
        const token =
            env.BWS_ACCESS_TOKEN ||
            (
                await ask('Access token of the BREAK-GLASS machine account (typing is hidden): ', { hidden: true })
            )?.trim();
        const project =
            flag('--project') || env.BWS_PROJECT_ID || (await ask('Bitwarden project id (not a secret): '))?.trim();
        if (!token || !project) {
            stderr.write('A token and a project id are needed.\n');
            return 1;
        }
        const child = { ...env, BWS_ACCESS_TOKEN: token };
        const run = (args, values = []) => {
            const result = spawnSync(bws, args, { env: child, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
            if (result.error || result.status !== 0)
                throw new Error(
                    redact(result.stderr || result.error?.message || `bws exited with ${result.status}`, [
                        ...values,
                        token,
                    ]).trim(),
                );
            return result.stdout;
        };

        // Names and ids only: the rest of the list, values included, is dropped at once.
        const existing = new Map();
        for (const item of JSON.parse(run(['secret', 'list', project, '-o', 'json']) || '[]'))
            existing.set(item.key, item.id);

        if (check) {
            let missingRequired = 0;
            for (const entry of secrets) {
                const name = secretName(app, variant, entry);
                const present = existing.has(name);
                if (!present && entry.required) missingRequired += 1;
                out(`${present ? 'present' : entry.required ? 'MISSING' : 'missing (optional)'}  ${name}`);
            }
            return missingRequired > 0 ? 1 : 0;
        }

        out(
            `App ${app.name ?? app.slug}, environment ${environmentOf(app, variant)}. Press enter to go on, s to skip a step, q to quit.`,
        );
        const stored = [];
        const skipped = [];
        for (const step of catalogue.steps) {
            const inStep = secrets.filter((entry) => entry.step === step.id);
            if (platform !== 'all' && !step.platforms.includes(platform)) continue;
            out();
            out(`== ${step.title}`);
            out(step.summary);
            out(`How: recipes/mobile-app/human-steps.md#${step.anchor}`);
            if (inStep.length === 0) {
                const answer = await ask('Done? [enter = yes, s = skip, q = quit] ');
                if (answer === null || answer.trim() === 'q') break;
                continue;
            }
            const answer = await ask('Have you done it? [enter = yes, s = skip this step, q = quit] ');
            if (answer === null || answer.trim() === 'q') break;
            if (answer.trim() === 's') {
                inStep.forEach((entry) => skipped.push(secretName(app, variant, entry)));
                continue;
            }
            for (const entry of inStep) {
                const name = secretName(app, variant, entry);
                const id = existing.get(name);
                out(`-- ${name}${entry.required ? '' : ' (optional)'}${id ? ' (already stored)' : ''}`);
                const prompt =
                    entry.kind === 'text'
                        ? 'Value (hidden; enter = skip): '
                        : `Path to the file${entry.kind === 'base64-file' ? ' (stored base64-encoded)' : ''} (enter = skip): `;
                const given = await ask(
                    id ? `${prompt.replace('enter = skip', 'enter = keep the stored one')}` : prompt,
                    { hidden: entry.kind === 'text' },
                );
                if (given === null) break;
                if (given.trim() === '') {
                    (id ? stored : skipped).push(name);
                    continue;
                }
                let value;
                try {
                    value = readValue(entry, entry.kind === 'text' ? given : given.trim());
                } catch (error) {
                    out(`Not stored: ${error.message}`);
                    skipped.push(name);
                    continue;
                }
                const note = noteFor(app, variant, entry);
                try {
                    if (id) run(['secret', 'edit', id, '--value', value, '--note', note, '-o', 'none'], [value]);
                    else run(['secret', 'create', name, value, project, '--note', note, '-o', 'none'], [value]);
                    stored.push(name);
                    out(`Stored ${name}.`);
                } catch (error) {
                    out(`Not stored: ${error.message}`);
                    skipped.push(name);
                }
            }
        }
        out();
        out(
            `Stored or kept: ${stored.length}. Left for later: ${skipped.length}${skipped.length ? ` (${skipped.join(', ')})` : ''}.`,
        );
        out(
            'Run again any time: stored secrets are kept unless you give a new value. `npm run secrets:guide -- --check` lists what is missing.',
        );
        return 0;
    } catch (error) {
        stderr.write(`${redact(error.message, [])}\n`);
        return 1;
    } finally {
        lines.close();
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = await main();
