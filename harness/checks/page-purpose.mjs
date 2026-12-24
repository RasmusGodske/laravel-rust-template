import { filesWith, problem, read } from '../lib/files.mjs';

export const meta = {
    rule: 'R37',
    name: 'page-purpose',
    summary:
        'every page (`*PurePage.vue` under domain-components) opens with a comment that says who comes, the one job and the reasons in order, and says what a modal on it is for',
    fix: 'put a comment at the top of the page file: `Purpose:`, `Who:`, `Job:` and `Reasons, in order:` with a numbered line for each reason (and `Not here:` where a reader would expect something); a page that opens a modal also says `Modal:` and what the modal is for',
};

const PAGES = 'resources/js/domain-components';

/** A page that opens a dialog of its own names it in the comment: a modal is a small page and has a purpose too. */
const OPENS_A_MODAL = /<(Modal|ConfirmDialog)\b/;

export function run(root) {
    const problems = [];
    for (const file of filesWith(root, PAGES, ['PurePage.vue'])) {
        const text = read(root, file);
        const comment = /^<!--([\s\S]*?)-->/.exec(text);
        if (!comment) {
            problems.push(
                problem(file, 1, 'the page has no purpose: a comment at the top of the file, before the script'),
            );
            continue;
        }
        const body = comment[1];
        for (const label of ['Purpose:', 'Who:', 'Job:'])
            if (!new RegExp(`^[ \\t]*${label}[ \\t]*\\S`, 'm').test(body))
                problems.push(problem(file, 1, `the purpose has no "${label}" line with words after it`));
        const reasons = /^\s*Reasons, in order:\s*$/m.exec(body);
        if (!reasons) problems.push(problem(file, 1, 'the purpose has no "Reasons, in order:" line'));
        else if (!/^[ \t]*1\.[ \t]*\S/m.test(body.slice(reasons.index)))
            problems.push(problem(file, 1, 'the purpose lists no reason: a numbered line under "Reasons, in order:"'));
        if (OPENS_A_MODAL.test(text) && !/^[ \t]*Modal:[ \t]*\S/m.test(body))
            problems.push(
                problem(
                    file,
                    1,
                    'the page opens a modal and the purpose has no "Modal:" line that says what it is for',
                ),
            );
    }
    return problems;
}
