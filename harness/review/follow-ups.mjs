#!/usr/bin/env node
/**
 * Writes the follow-ups of a review (what the round cap let through) as the body of one issue: `node follow-ups.mjs <report.json> <pull request number>`.
 * Prints nothing when there are none.
 */
import { readFileSync } from 'node:fs';

export function followUps(report, number) {
    // Only once the round cap has been reached; before it, nice-to-haves stay in the review comment.
    if (!report.findings.some((finding) => finding.status === 'follow_up')) return '';
    const left = report.findings.filter((finding) => finding.status === 'follow_up' || finding.status === 'reported');
    return [
        `Left over from the review of #${number}: none of these blocked the merge.`,
        '',
        ...left.map((f) =>
            `- [ ] **${f.severity.replace('_', '-')}** ${f.file ?? ''}${f.line ? `:${f.line}` : ''}: ${f.text ?? ''} ${f.consequence ? `If it ships: ${f.consequence}` : ''} ${f.why ?? ''}`.replace(
                / +/g,
                ' ',
            ),
        ),
        '',
    ].join('\n');
}

if (import.meta.url === `file://${process.argv[1]}`) {
    const [file, number] = process.argv.slice(2);
    process.stdout.write(followUps(JSON.parse(readFileSync(file, 'utf8')), number));
}
