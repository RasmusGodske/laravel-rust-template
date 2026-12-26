/**
 * The message the server sent with this page, unless the person has dismissed that very message (by opening or closing a dialog).
 * A dismissal belongs to the answer it was made on: the connected page forgets it when a new answer has come, so that the same words
 * arriving again (a second wrong code) show again.
 */
export function visibleServerProblem(said: string | null, dismissed: string | null): string | null {
    return said !== null && said === dismissed ? null : said;
}
