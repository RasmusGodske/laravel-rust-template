// Decide what the dependency scan stops on. The scanner fails on every finding, an "unmaintained" notice included; a notice that no one has filed a vulnerability for is
// told in the log and does not stop the build, everything else does (and an ignore with a reason and an end date in `osv-scanner.toml` still hides a finding).
//   node harness/ci/osv-findings.mjs <scanner-output.json>
// The kinds that do not stop: `unmaintained` and `notice` (the advisory database's own word for "informational"). `unsound` stops: the crate can misbehave.
import { readFileSync } from 'node:fs';

export const TOLD_NOT_STOPPED = new Set(['unmaintained', 'notice']);

/** The findings of the scanner's JSON output, each as `{ id, package, version, informational }`. */
export function findings(output) {
    const found = [];
    for (const result of output.results ?? [])
        for (const entry of result.packages ?? [])
            for (const vulnerability of entry.vulnerabilities ?? [])
                found.push({
                    id: vulnerability.id,
                    package: entry.package?.name,
                    version: entry.package?.version,
                    informational: vulnerability.database_specific?.informational ?? null,
                    summary: vulnerability.summary ?? '',
                });
    return found;
}

/** What stops the build, and what is only told. */
export function decide(output) {
    const all = findings(output);
    const told = all.filter((finding) => finding.informational && TOLD_NOT_STOPPED.has(String(finding.informational)));
    const stops = all.filter((finding) => !told.includes(finding));
    return { stops, told };
}

const line = (finding) =>
    `${finding.id}  ${finding.package} ${finding.version}${finding.informational ? `  (${finding.informational})` : ''}  ${finding.summary}`.trimEnd();

if (process.argv[1] && import.meta.url === new URL(process.argv[1], 'file:').href) {
    const { stops, told } = decide(JSON.parse(readFileSync(process.argv[2], 'utf8')));
    for (const finding of told) console.log(`notice (does not stop the build): ${line(finding)}`);
    for (const finding of stops) console.error(`finding: ${line(finding)}`);
    if (stops.length > 0) {
        console.error(
            `${stops.length} finding(s) stop the build: update the dependency, or accept it in osv-scanner.toml with a reason and an end date.`,
        );
        process.exit(1);
    }
}
