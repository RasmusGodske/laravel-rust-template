import { filesWith, lineOf, problem, read, walk } from '../lib/files.mjs';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const meta = {
    rule: 'R25',
    name: 'pinned-dependencies',
    summary:
        'a dependency is pinned to one exact version: an image by digest, a pipeline step by commit, an npm package by exact version, a downloaded tool by checksum',
    fix: 'write the digest (`image@sha256:..`) or the commit (`uses: owner/action@<40 hex> # vX.Y.Z`) and let Renovate move it; write `1.2.3` in package.json, not `^1.2.3`; download a tool to a file and check its pinned checksum before using it (`harness/ci/security-tools.sh`)',
};

const DIGEST = /@sha256:[0-9a-f]{64}/;

export function run(root) {
    const problems = [];
    // Images: every FROM of a Dockerfile (a stage name is not an image), every `image:` of a workflow, every `docker run` in a script.
    for (const file of walk(root).filter((name) => /(^|\/)Dockerfile[^/]*$/.test(name))) {
        const text = read(root, file);
        const stages = new Set();
        for (const match of text.matchAll(/^FROM\s+(?:--platform=\S+\s+)?(\S+)(?:\s+AS\s+(\S+))?/gim)) {
            if (match[1] !== 'scratch' && !stages.has(match[1]) && !DIGEST.test(match[1]))
                problems.push(problem(file, lineOf(text, match.index), `${match[1]} is not pinned by digest`));
            if (match[2]) stages.add(match[2]);
        }
    }
    for (const file of filesWith(root, '.github/workflows', ['.yml', '.yaml'])) {
        const text = read(root, file);
        for (const match of text.matchAll(/^\s*-?\s*uses:\s*['"]?([^\s'"#]+)/gm)) {
            if (match[1].startsWith('./')) continue;
            if (!/@[0-9a-f]{40}$/.test(match[1]))
                problems.push(problem(file, lineOf(text, match.index), `${match[1]} is not pinned to a commit`));
        }
        for (const match of text.matchAll(/^[ \t]*image:[ \t]*(\S+)/gm))
            if (!DIGEST.test(match[1]))
                problems.push(problem(file, lineOf(text, match.index), `${match[1]} is not pinned by digest`));
    }
    // A download that is run or unpacked as it arrives (`curl ... | tar`, `curl ... | sh`) is a tool at whatever version the server sends, with no checksum:
    // download it to a file, check its digest against a pinned one and only then use it (`harness/ci/security-tools.sh` does).
    for (const file of [
        ...filesWith(root, '.github/workflows', ['.yml', '.yaml']),
        ...filesWith(root, 'harness/ci', ['.sh']),
    ]) {
        const text = read(root, file);
        for (const match of text.matchAll(/\b(?:curl|wget)\b[^\n|]*\|\s*(?:sudo\s+)?(?:tar|sh|bash|unzip)\b/g))
            problems.push(
                problem(
                    file,
                    lineOf(text, match.index),
                    'a download is run or unpacked as it arrives, with no pinned checksum',
                ),
            );
    }
    for (const file of filesWith(root, 'harness', ['.sh'])) {
        const text = read(root, file);
        for (const match of text.matchAll(
            /docker run [^\n]*?\s((?:postgres|redis|mysql|node|nginx)[:\w.\-]*)(?:@\S+)?/g,
        ))
            if (!DIGEST.test(match[0]))
                problems.push(problem(file, lineOf(text, match.index), `${match[1]} is not pinned by digest`));
    }
    const pkg = join(root, 'package.json');
    if (existsSync(pkg)) {
        const parsed = JSON.parse(read(root, 'package.json'));
        for (const kind of ['dependencies', 'devDependencies', 'optionalDependencies'])
            for (const [name, range] of Object.entries(parsed[kind] ?? {}))
                if (!/^\d+\.\d+\.\d+(?:-[\w.]+)?$/.test(range))
                    problems.push(problem('package.json', 1, `${name} is "${range}", not one exact version`));
    }
    problems.push(...renovate(root));
    return problems;
}

/** The bot's config must wait 14 days for a new version, take a security fix at once, and run on a schedule. */
function renovate(root) {
    if (!existsSync(join(root, 'renovate.json')))
        return [problem('renovate.json', 1, 'is missing: nothing proposes dependency updates')];
    let config;
    try {
        config = JSON.parse(read(root, 'renovate.json'));
    } catch (error) {
        return [problem('renovate.json', 1, `is not valid JSON: ${error.message}`)];
    }
    const found = [];
    if (!/^(?:1[4-9]|[2-9]\d|\d{3,}) days?$/.test(String(config.minimumReleaseAge ?? '')))
        found.push(problem('renovate.json', 1, 'minimumReleaseAge is not at least 14 days: a new version must wait'));
    const security = config.vulnerabilityAlerts;
    if (!security || (security.minimumReleaseAge !== null && security.minimumReleaseAge !== '0 days'))
        found.push(
            problem(
                'renovate.json',
                1,
                'vulnerabilityAlerts must set minimumReleaseAge to null: a security fix is taken at once',
            ),
        );
    if (!config.schedule?.length)
        found.push(problem('renovate.json', 1, 'has no schedule: updates are proposed on one'));
    return found;
}
