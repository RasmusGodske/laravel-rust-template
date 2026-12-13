/**
 * Which page numbers a pagination control shows — pure, framework-neutral.
 *
 */

type PaginationWindowItem = number | 'ellipsis';

/**
 * The first and last page are always shown, plus `onEachSide` pages around the
 * current one; a gap of skipped pages becomes one `'ellipsis'`. When truncating
 * would hide no more than a single page per gap anyway, every page is listed.
 */
export function paginationWindow(current: number, last: number, onEachSide: number): PaginationWindowItem[] {
    if (last <= onEachSide * 2 + 5) {
        return Array.from({ length: last }, (_, i) => i + 1);
    }

    const out: PaginationWindowItem[] = [1];
    const lo = Math.max(2, current - onEachSide);
    const hi = Math.min(last - 1, current + onEachSide);

    if (lo > 2) out.push('ellipsis');
    for (let i = lo; i <= hi; i++) out.push(i);
    if (hi < last - 1) out.push('ellipsis');
    out.push(last);

    return out;
}
