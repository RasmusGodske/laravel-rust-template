/**
 * Framework-neutral logic behind TransferList: the result/event types, filter bookkeeping and the
 * optimistic views that make a move feel instant while the real response is still in flight.
 * Kept free of Vue.
 */

/** What a panel is told about its rows; the page's query composable produces one per panel. */
export interface TransferListResult<TRow> {
    rows: TRow[];
    /** Rows matching the panel's search and filters. */
    total: number;
    /** Rows in the panel's scope, ignoring search and filters. */
    scopeTotal: number;
    loading: boolean;
    error: string | null;
}

export interface TransferListNoun {
    one: string;
    many: string;
}

/** Copy for the three empty states plus the search box; every field has a default in the pattern. */
export interface TransferListCopy {
    searchPlaceholder: string;
    /** Directory is empty because everything has been added. */
    allAddedTitle: string;
    allAddedDescription?: string;
    /** Selected is empty and nothing is being filtered. */
    nothingSelectedTitle: string;
    nothingSelectedDescription?: string;
    /** A panel is empty because search or filters match nothing. */
    noMatchesTitle: string;
    noMatchesDescription?: string;
}

export type TransferListSide = 'directory' | 'selected';

export const TRANSFER_LIST_SIDES: readonly TransferListSide[] = ['directory', 'selected'];

/** Column key of the + / × move column TransferList appends to the page's columns. */
export const MOVE_KEY = 'transfer-move';

/** How many removed rows the Removed list names before it says "+N more". */
export const REMOVED_LIST_LIMIT = 12;

const DEFAULT_COPY: TransferListCopy = {
    searchPlaceholder: 'Search…',
    allAddedTitle: 'Everything has been added',
    nothingSelectedTitle: 'Nothing selected yet',
    nothingSelectedDescription: 'Add items from the directory.',
    noMatchesTitle: 'No matches',
    noMatchesDescription: 'Try a different search or filter.',
};

/** The page's copy laid over the defaults; fields the page leaves undefined keep their default. */
export function mergeCopy(copy: Partial<TransferListCopy> | undefined): TransferListCopy {
    const merged: TransferListCopy = { ...DEFAULT_COPY };
    for (const [key, value] of Object.entries(copy ?? {})) {
        if (value !== undefined) {
            (merged as unknown as Record<string, string>)[key] = value;
        }
    }
    return merged;
}

/** The part of a query a person controls on one panel: search, the opaque filters, and the page. */
export type TransferListQuery<TFilters extends object> = Partial<TFilters> & {
    search: string | null;
    page: number;
    perPage: number;
};

/** Directory asks for everyone not yet chosen. */
export type TransferListDirectoryQuery<TFilters extends object> = TransferListQuery<TFilters> & {
    excludeIds: number[];
};

/** Selected asks for the chosen ids, with the recently added ones first. */
export type TransferListSelectedQuery<TFilters extends object> = TransferListQuery<TFilters> & {
    ids: number[];
    pinIds: number[];
};

/** "Add everyone matching": the page resolves the ids and updates the value. */
export type TransferListAddMatchingEvent<TFilters extends object> = Partial<TFilters> & {
    search: string | null;
    excludeIds: number[];
};

/** "Remove everyone matching" while search or filters are active. */
export type TransferListRemoveMatchingEvent<TFilters extends object> = Partial<TFilters> & {
    search: string | null;
    ids: number[];
};

function isActiveFilterValue(value: unknown): boolean {
    if (Array.isArray(value)) {
        return value.length > 0;
    }
    return value !== null && value !== undefined && value !== '' && value !== false;
}

/** The filter state is opaque to TransferList: a filter counts as active when its value is non-empty. */
export function countActiveFilters(filters: object): number {
    return Object.values(filters).filter(isActiveFilterValue).length;
}

/** Search plus filters; drives "N matching" vs "N available", the bulk button labels and "Clear all". */
export function countActiveRefinements(search: string, filters: object): number {
    return (search.trim() !== '' ? 1 : 0) + countActiveFilters(filters);
}

/** Last page that can hold rows; at least 1. */
export function lastPageOf(total: number, pageSize: number): number {
    return Math.max(1, Math.ceil(total / pageSize));
}

/** "1–8 of 18" for the panel footer; null when there is nothing to range over. */
export function rangeSummary(page: number, pageSize: number, shownRows: number, total: number): string | null {
    if (total <= 0 || shownRows <= 0) {
        return null;
    }
    const from = (page - 1) * pageSize + 1;
    return `${from}–${from + shownRows - 1} of ${total}`;
}

/** The panel's count line: "Searching…", "6 matching", "24 available", "4 people". */
export function countLabel(input: { side: TransferListSide; filtered: boolean; firstLoad: boolean; total: number; noun: TransferListNoun }): string {
    const { side, filtered, firstLoad, total, noun } = input;
    if (firstLoad && side === 'directory') {
        return 'Searching…';
    }
    if (filtered) {
        return `${total} matching`;
    }
    if (side === 'directory') {
        return `${total} available`;
    }
    return `${total} ${total === 1 ? noun.one : noun.many}`;
}

/** The bulk button's label: everything when unfiltered, "N matching" when search or filters apply. */
export function bulkLabel(side: TransferListSide, filtered: boolean, total: number): string {
    if (side === 'directory') {
        return filtered ? `Add ${total} matching` : `Add all ${total}`;
    }
    return filtered ? `Remove ${total} matching` : 'Remove all';
}

/** What an empty panel says; null while the panel still has rows to show. */
export function emptyStateCopy(
    side: TransferListSide,
    filtered: boolean,
    total: number,
    copy: TransferListCopy,
): { title: string; description?: string } | null {
    if (total > 0) {
        return null;
    }
    if (filtered) {
        return { title: copy.noMatchesTitle, description: copy.noMatchesDescription };
    }
    return side === 'directory'
        ? { title: copy.allAddedTitle, description: copy.allAddedDescription }
        : { title: copy.nothingSelectedTitle, description: copy.nothingSelectedDescription };
}

/** Ids chosen since mount, given one change of the value: new ids join, dropped ids leave. */
export function trackAdded(added: ReadonlySet<number>, previous: readonly number[], next: readonly number[]): ReadonlySet<number> {
    const nextSet = new Set(next);
    const previousSet = new Set(previous);
    const tracked = new Set(added);
    for (const id of next) {
        if (!previousSet.has(id)) tracked.add(id);
    }
    for (const id of previous) {
        if (!nextSet.has(id)) tracked.delete(id);
    }
    return tracked;
}

function countMissing(ids: ReadonlySet<number>, from: ReadonlySet<number>): number {
    let count = 0;
    for (const id of ids) {
        if (!from.has(id)) {
            count += 1;
        }
    }
    return count;
}

interface OptimisticView<TRow> {
    rows: TRow[];
    total: number;
}

/**
 * The directory as the person should see it right now. `snapshot` is the value the landed response
 * was requested with: anything chosen since then is hidden and counted off immediately, so a
 * response that is still in flight never shows a row that has already moved. A row removed since
 * then is counted back in when nothing is filtered (it matches), but not shown: where it sorts is
 * the server's to say.
 */
export function directoryView<TRow extends { id: number }>(input: {
    result: TransferListResult<TRow>;
    value: ReadonlySet<number>;
    snapshot: ReadonlySet<number>;
    filtered: boolean;
}): OptimisticView<TRow> {
    const { result, value, snapshot, filtered } = input;
    const returned = filtered ? 0 : countMissing(snapshot, value);
    return {
        rows: result.rows.filter(row => !value.has(row.id)),
        total: Math.max(0, result.total - countMissing(value, snapshot) + returned),
    };
}

/**
 * The selected side as the person should see it right now.
 *
 * Removed rows drop out and the count follows. Newly added rows join the pinned group at the top,
 * sorted by name exactly as the server sorts that group, so the landing response changes nothing
 * visible. Rows are only injected when that can be done faithfully: on the first page, with no
 * search or filters (an added row might not match them), and when every newly added row is known
 * from the cache (a bulk add can pin rows the panel has never seen). Earlier pinned rows come from
 * the response itself. If some earlier pinned rows are not on this page, a new row that sorts after
 * the last one shown belongs on a later page and is left out. Otherwise the rows wait for the
 * response; the count still adjusts.
 */
export function selectedView<TRow extends { id: number }>(input: {
    result: TransferListResult<TRow>;
    value: ReadonlySet<number>;
    snapshot: ReadonlySet<number>;
    pinIds: ReadonlySet<number>;
    cache: ReadonlyMap<number, TRow>;
    page: number;
    pageSize: number;
    filtered: boolean;
    nameOf: (row: TRow) => string;
}): OptimisticView<TRow> {
    const { result, value, snapshot, pinIds, cache, page, pageSize, filtered, nameOf } = input;
    const removed = countMissing(snapshot, value);
    const added = countMissing(value, snapshot);
    const total = Math.max(0, filtered ? result.total - removed : result.total + added - removed);
    const remaining = result.rows.filter(row => value.has(row.id));

    const pinned = [...pinIds].filter(id => value.has(id));
    const newlyPinned = pinned.filter(id => !snapshot.has(id));
    const injectable = !filtered && page === 1 && newlyPinned.length > 0 && newlyPinned.every(id => cache.has(id));
    if (!injectable) {
        return { rows: remaining, total };
    }

    const byName = (a: TRow, b: TRow) => nameOf(a).localeCompare(nameOf(b)) || a.id - b.id;
    const shownPinned = remaining.filter(row => pinIds.has(row.id));
    const olderPinned = pinned.length - newlyPinned.length;
    const sortedShown = [...shownPinned].sort(byName);
    const lastShown = sortedShown[sortedShown.length - 1];
    const fresh = newlyPinned
        .map(id => cache.get(id) as TRow)
        .filter(row => olderPinned <= shownPinned.length || lastShown === undefined || byName(row, lastShown) < 0);

    const pinnedRows = [...new Map([...shownPinned, ...fresh].map(row => [row.id, row])).values()].sort(byName);
    const rest = remaining.filter(row => !pinIds.has(row.id));
    return { rows: [...pinnedRows, ...rest].slice(0, pageSize), total };
}
