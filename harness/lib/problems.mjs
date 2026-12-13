export function format(check, problems) {
    const lines = [`✗ ${check.rule} ${check.name}: ${check.summary}`];
    for (const found of problems)
        lines.push(`    ${found.file}${found.line ? `:${found.line}` : ''}: ${found.message}`);
    lines.push(`    how to fix: ${check.fix}`);
    lines.push(`    doc: harness/docs/checks/${check.name}.md`);
    return lines.join('\n');
}
