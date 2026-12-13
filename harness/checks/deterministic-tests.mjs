import { problem } from '../lib/files.mjs';
import { bare, rustFacts } from '../lib/rust-facts.mjs';

export const meta = {
    rule: 'R8',
    name: 'deterministic-tests',
    summary:
        'code reads the time only through `laravel::now()`, and nothing reads the system clock, uses unseeded randomness or really sleeps',
    fix: 'read the time with `laravel::now()` and move it in a test with `app.travel(..)`; take a seeded generator; never sleep',
};

const CLOCKS = [
    /^(?:std::time::|chrono::)?(?:SystemTime|Instant)::now$/,
    /^(?:chrono::)?(?:Utc|Local)::now$/,
    /^(?:std::)?thread::sleep$/,
    /^tokio::time::sleep$/,
    /^(?:rand::)?(?:thread_rng|rng|random)$/,
    /^fastrand::/,
    /(?:^|::)OsRng$/,
];

export function run(root) {
    const problems = [];
    for (const [file, facts] of rustFacts(root, ['src', 'tests', 'database'])) {
        if (facts.error) continue;
        for (const path of facts.paths) {
            const name = bare(path.path);
            // `rand::random()` is the call; a bare `random` is some other function.
            if (CLOCKS.some((pattern) => pattern.test(name)) && !/^(?:thread_rng|rng|random)$/.test(name))
                problems.push(
                    problem(
                        file,
                        path.line,
                        `reads the clock, randomness or sleeps (${name}): use laravel::now() and app.travel(..)`,
                    ),
                );
        }
    }
    return problems;
}
