// The version of a release of the app: `YYYY.MM.DD.N`, a calendar version with a counter for the day. The release
// workflow computes it, tags the commit with it and builds the app with it; nobody types one.
//   node harness/release/version.mjs next            the next version, from the tags of this repository
//   node harness/release/version.mjs build-number V  the store build number of version V
import { execFileSync } from 'node:child_process';

const VERSION = /^(\d{4})\.(\d{2})\.(\d{2})\.(\d+)$/;

/** `2026.12.14` for a date, in UTC. */
export function dayOf(date) {
    return date.toISOString().slice(0, 10).replaceAll('-', '.');
}

/**
 * The next version: today's date and one more than the highest counter among today's tags (1 when there is none).
 * A tag from a later day than today fails, because a version must be higher than every earlier one.
 */
export function nextVersion(tags, now = new Date()) {
    const today = dayOf(now);
    let highest = 0;
    for (const tag of tags) {
        const match = tag.match(VERSION);
        if (!match) continue;
        const day = `${match[1]}.${match[2]}.${match[3]}`;
        if (day > today)
            throw new Error(`the tag ${tag} is from a later day than today (${today}): versions only go up`);
        if (day === today) highest = Math.max(highest, Number(match[4]));
    }
    return `${today}.${highest + 1}`;
}

/**
 * The store build number of a version: the two-digit year, month and day, and the counter as two digits (2026.12.14.2 is
 * 26121402). It rises with every release, which the app stores require of a build number, and fits a 32-bit integer
 * (2,147,483,647) until 2099. A counter of 100 or more in one day would break the order, so it fails.
 */
export function storeBuildNumber(version) {
    const match = version.match(VERSION);
    if (!match) throw new Error(`${version} is not a version of the form YYYY.MM.DD.N`);
    const counter = Number(match[4]);
    if (counter > 99)
        throw new Error(`${version}: more than 99 releases in one day cannot be told apart in a build number`);
    return Number(`${match[1].slice(2)}${match[2]}${match[3]}${String(counter).padStart(2, '0')}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
    const [command, argument] = process.argv.slice(2);
    if (command === 'next') {
        const tags = execFileSync('git', ['tag', '--list'], { encoding: 'utf8' }).split('\n').filter(Boolean);
        console.log(nextVersion(tags));
    } else if (command === 'build-number' && argument) {
        console.log(storeBuildNumber(argument));
    } else {
        console.error('usage: version.mjs next | build-number <version>');
        process.exit(2);
    }
}
