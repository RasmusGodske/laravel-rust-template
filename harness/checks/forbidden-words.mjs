import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { problem, walk } from '../lib/files.mjs';

export const meta = {
    rule: 'R10',
    name: 'forbidden-words',
    summary: 'no trace of a forbidden word in the tree, the commit history, the author names or the branch names',
    fix: 'remove or reword the line; the word list (one word per line) is kept outside the repository, in FORBIDDEN_WORDS or FORBIDDEN_WORDS_FILE, and never committed',
};

function words() {
    const raw =
        process.env.FORBIDDEN_WORDS ??
        (process.env.FORBIDDEN_WORDS_FILE && existsSync(process.env.FORBIDDEN_WORDS_FILE)
            ? readFileSync(process.env.FORBIDDEN_WORDS_FILE, 'utf8')
            : '');
    return raw
        .split(/[\n,]/)
        .map((word) => word.trim().toLowerCase())
        .filter(Boolean);
}

const git = (root, args) => {
    try {
        return execFileSync('git', args, {
            cwd: root,
            encoding: 'utf8',
            maxBuffer: 256 * 1024 * 1024,
            stdio: ['ignore', 'pipe', 'ignore'],
        });
    } catch {
        return '';
    }
};

export function run(root) {
    const list = words();
    if (list.length === 0) {
        if (process.env.REQUIRE_FORBIDDEN_WORDS === '1')
            return [problem('FORBIDDEN_WORDS', 0, 'the word list is not set, and this run requires it')];
        console.error('forbidden-words: no list in FORBIDDEN_WORDS, so the scan is skipped (CI sets it)');
        return [];
    }
    const problems = [];
    const hits = (text) => list.filter((word) => text.toLowerCase().includes(word));
    for (const file of walk(root, '.', { keep: ['public'] })) {
        if (file.startsWith('harness/fixtures/') && !process.env.SCAN_FIXTURES) continue;
        let text;
        try {
            text = readFileSync(join(root, file), 'latin1');
        } catch {
            continue;
        }
        // The file names under design-principle-coverage are the package's rule keys, which the template cannot rename:
        // there only the content is scanned.
        const label = file.startsWith('design-principle-coverage/') ? '' : file + '\n';
        const lowered = (label + text).toLowerCase();
        for (const word of list) {
            const index = lowered.indexOf(word);
            if (index >= 0)
                problems.push(
                    problem(
                        file,
                        text.slice(0, Math.max(0, index - label.length)).split('\n').length,
                        'contains a forbidden word',
                    ),
                );
        }
    }
    // History: messages, authors and committers, every branch and tag name.
    for (const entry of git(root, ['log', '--all', '--format=%H%x1f%an%x1f%ae%x1f%cn%x1f%ce%x1f%B%x1e']).split(
        '\x1e',
    )) {
        if (!entry.trim()) continue;
        const [hash = '', ...rest] = entry.trim().split('\x1f');
        if (hits(rest.join('\n')).length > 0)
            problems.push(
                problem(`commit ${hash.slice(0, 10)}`, 0, 'a forbidden word in its message, author or committer'),
            );
    }
    // History: what each commit added, line by line, so a word that was committed and later removed is still found.
    for (const entry of git(root, ['log', '--all', '-p', '--no-color', '--format=%x1e%H']).split('\x1e')) {
        const [hash = '', ...body] = entry.split('\n');
        if (!hash.trim()) continue;
        const added = body.filter((line) => line.startsWith('+') && !line.startsWith('+++')).join('\n');
        if (hits(added).length > 0)
            problems.push(problem(`commit ${hash.trim().slice(0, 10)}`, 0, 'a forbidden word in what it added'));
    }
    for (const ref of git(root, ['for-each-ref', '--format=%(refname)']).split('\n')) {
        if (hits(ref).length > 0) problems.push(problem(`ref ${ref}`, 0, 'a forbidden word in a branch or tag name'));
    }
    return problems;
}
