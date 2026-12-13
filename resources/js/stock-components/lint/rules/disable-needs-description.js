/**
 * An `eslint-disable` comment says why: `// eslint-disable-next-line rule -- the reason`. A disable without a reason is a rule
 * switched off that nobody can judge later (is the cause still there?), so it is reported. Covers `eslint-disable`,
 * `eslint-disable-next-line` and `eslint-disable-line`, in a script comment (`//` or block) and in a Vue template comment
 * (`<!-- eslint-disable … -->`). Whether the reason is a good one is for the review; this only requires one.
 *
 * The written rule is `.claude/rules/project/frontend/vue-spec-lint-conventions.md`, "`eslint-disable`: name the rule, give the reason
 * after ` -- `"; a bare disable (no rule named), which this rule cannot report, is caught by no-bare-eslint-disable.test.ts.
 */
const DIRECTIVE = /^\s*eslint-disable(?:-next-line|-line)?(?=\s|$)/;
const DESCRIPTION = /\s-{2,}\s+(\S[\s\S]*)$/;

/** @type {import('eslint').Rule.RuleModule} */
export default {
    meta: {
        type: 'problem',
        docs: { description: 'Every eslint-disable comment carries a description after ` -- `' },
        schema: [],
        messages: {
            missingDescription:
                'This eslint-disable comment gives no reason. Add one after the rules: `eslint-disable-next-line rule -- why it must be off here`.',
        },
    },
    create(context) {
        const sourceCode = context.sourceCode;

        return {
            Program() {
                const comments = [
                    ...sourceCode.getAllComments(),
                    ...(sourceCode.ast.templateBody?.comments ?? []),
                    ...(sourceCode.ast.comments ?? []),
                ];
                const reported = new Set();
                for (const comment of comments) {
                    if (!DIRECTIVE.test(comment.value) || DESCRIPTION.test(comment.value) || reported.has(comment.range[0])) continue;
                    reported.add(comment.range[0]);
                    context.report({ loc: comment.loc, messageId: 'missingDescription' });
                }
            },
        };
    },
};
