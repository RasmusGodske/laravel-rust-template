import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { problem } from '../lib/files.mjs';

export const meta = {
    rule: 'R34',
    name: 'protected-data',
    summary:
        'the key that encrypts stored values is not in the image the app runs from: the Dockerfile sets no `APP_KEY` or `APP_PREVIOUS_KEYS`, and `.dockerignore` keeps `.env` out; and `.env.example` leaves `APP_KEY` empty',
    fix: 'remove the key from the Dockerfile (pass it with `docker run -e APP_KEY=...` or the secret store), add `.env` to `.dockerignore`, and leave `APP_KEY=` empty in `.env.example`',
};

export function run(root) {
    const problems = [];
    const dockerfile = join(root, 'Dockerfile');
    if (existsSync(dockerfile)) {
        readFileSync(dockerfile, 'utf8')
            .split('\n')
            .forEach((line, index) => {
                if (/^\s*(ENV|ARG)\s+.*\bAPP_(PREVIOUS_)?KEYS?\b\s*=?\s*\S/.test(line) && !line.trim().startsWith('#'))
                    problems.push(
                        problem(
                            'Dockerfile',
                            index + 1,
                            'sets the application key in the image: the key is read at start from the environment',
                        ),
                    );
            });
    }
    const ignore = join(root, '.dockerignore');
    if (existsSync(dockerfile) && !(existsSync(ignore) && /^\.env\s*$/m.test(readFileSync(ignore, 'utf8'))))
        problems.push(problem('.dockerignore', 1, 'does not list `.env`: a key in it would be copied into the image'));
    const example = join(root, '.env.example');
    if (existsSync(example)) {
        const key = readFileSync(example, 'utf8').match(/^APP_KEY=(.*)$/m);
        if (key && key[1].trim() !== '')
            problems.push(problem('.env.example', 1, 'has a value for APP_KEY: leave it empty'));
    }
    return problems;
}
