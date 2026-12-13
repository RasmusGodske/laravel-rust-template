// The scheduled run's second job: dependency update pull requests that have waited too long. A proposal nobody
// answers is a dependency nobody watches. Reads the open pull requests of the bot named in renovate.json.
import { execFileSync } from 'node:child_process';

export const MAX_DAYS = 7;
/** The bot's account, as GitHub reports it for a Renovate app. */
export const BOT = 'renovate[bot]';

/** The pull requests of `pulls` opened by the bot more than `days` days before `now`. */
export function stale(pulls, now, days = MAX_DAYS) {
    return pulls.filter((pull) => pull.author?.login === BOT && (now - new Date(pull.createdAt)) / 86_400_000 > days);
}

if (import.meta.url === `file://${process.argv[1]}`) {
    const out = execFileSync(
        'gh',
        ['pr', 'list', '--state', 'open', '--limit', '200', '--json', 'number,title,createdAt,author'],
        {
            encoding: 'utf8',
        },
    );
    const late = stale(JSON.parse(out), new Date());
    for (const pull of late) console.error(`#${pull.number} has waited more than ${MAX_DAYS} days: ${pull.title}`);
    if (late.length > 0) process.exit(1);
    console.log('no dependency update has waited more than a week');
}
