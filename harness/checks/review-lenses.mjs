import { existsSync } from 'node:fs';
import { problem, read } from '../lib/files.mjs';
import { loadLenses } from '../review/lenses.mjs';

export const meta = {
    rule: 'R21',
    name: 'review-lenses',
    summary: 'every review lens has triggers and numbered points, and REVIEW.md names every lens',
    fix: 'give the lens file `triggers` (globs) in its frontmatter and a `## Points` section with a numbered list; link it from REVIEW.md',
};

export function run(root) {
    const problems = [];
    if (!existsSync(`${root}/REVIEW.md`)) problems.push(problem('REVIEW.md', 0, 'REVIEW.md is missing'));
    const review = existsSync(`${root}/REVIEW.md`) ? read(root, 'REVIEW.md') : '';
    const lenses = loadLenses(root);
    if (lenses.length === 0) problems.push(problem('review/lenses', 0, 'there are no lenses'));
    for (const lens of lenses) {
        if (lens.triggers.length === 0)
            problems.push(problem(lens.file, 1, 'the lens has no triggers: it would never apply, or always'));
        if (lens.points.length === 0)
            problems.push(problem(lens.file, 1, 'the lens has no numbered points under `## Points`'));
        const numbers = lens.points.map((point) => point.n);
        if (numbers.some((n, index) => n !== index + 1))
            problems.push(problem(lens.file, 1, `the points are not numbered 1, 2, 3...: ${numbers.join(', ')}`));
        if (!review.includes(`review/lenses/${lens.name}.md`))
            problems.push(problem('REVIEW.md', 0, `REVIEW.md does not link the lens ${lens.name}`));
    }
    return problems;
}
