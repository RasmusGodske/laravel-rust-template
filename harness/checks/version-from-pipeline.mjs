import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { problem, read } from '../lib/files.mjs';

export const meta = {
    rule: 'R26',
    name: 'version-from-pipeline',
    summary:
        'the version of a build is set by the release pipeline and compiled into the binary, and the app has a version endpoint',
    fix: 'keep `build.rs` reading APP_VERSION, the Dockerfile taking it as an ARG, the release workflow passing it, and the version route mounted',
};

/** Each pair: where to look, and what must be there. */
const MUST = [
    ['build.rs', /APP_VERSION/, 'build.rs does not read APP_VERSION, so the binary cannot know its version'],
    ['Dockerfile', /ARG APP_VERSION/, 'the Dockerfile does not take APP_VERSION as an argument'],
    [
        '.github/workflows/release.yml',
        /--build-arg APP_VERSION=/,
        'the release workflow does not pass the version to the build',
    ],
    ['.github/workflows/release.yml', /git tag /, 'the release workflow does not tag the commit with the version'],
    ['src/routes/api/version.rs', /"\/version"/, 'there is no version route in the API'],
];

export function run(root) {
    const problems = [];
    for (const [file, pattern, message] of MUST) {
        if (!existsSync(join(root, file))) problems.push(problem(file, 1, `is missing: ${message}`));
        else if (!pattern.test(read(root, file))) problems.push(problem(file, 1, message));
    }
    return problems;
}
