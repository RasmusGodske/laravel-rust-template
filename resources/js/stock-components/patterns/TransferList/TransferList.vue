<script setup lang="ts" generic="TRow extends { id: number }, TFilters extends object = Record<string, any>">
/**
 * Canonical TransferList pattern — a two-panel selection editor: the directory on the left, the
 * chosen rows on the right, and a plain list of ids (`v-model`) in between.
 *
 * The hard part lives here so pages stay thin:
 *   - Moves are optimistic. The value changes at once, the moved row leaves its panel, new rows
 *     appear at the top of Selected sorted by name (the order the server returns), and counts follow.
 *   - Refetches caused by a move are silent. Only search, filters and paging dim the panel, and
 *     only the first load shows a skeleton.
 *   - Ticked rows persist across pages; the header checkbox covers the visible rows.
 *   - With a `baseline`, rows added since then wear a "New" badge and removed ones are listed
 *     below the panels with undo.
 *
 * The filter state is opaque: the `#filters` slot renders each panel's filter controls and reports
 * changes through `update(patch)`; TransferList merges them into that panel's events.
 */
import { computed, nextTick, onMounted, reactive, shallowReactive, shallowRef, useSlots, watch, type Component } from 'vue';
import { Inbox } from 'lucide-vue-next';
import type { DataTableColumn } from '@/stock-components/patterns/DataTable';
import TransferListPanel from './TransferListPanel.vue';
import TransferListRemoved from './TransferListRemoved.vue';
import {
    TRANSFER_LIST_SIDES,
    MOVE_KEY,
    REMOVED_LIST_LIMIT,
    bulkLabel,
    countActiveRefinements,
    countLabel,
    directoryView,
    emptyStateCopy,
    lastPageOf,
    mergeCopy,
    rangeSummary,
    selectedView,
    trackAdded,
    type TransferListAddMatchingEvent,
    type TransferListCopy,
    type TransferListDirectoryQuery,
    type TransferListNoun,
    type TransferListRemoveMatchingEvent,
    type TransferListResult,
    type TransferListSelectedQuery,
    type TransferListSide,
} from './transferListLogic';

const props = withDefaults(
    defineProps<{
        /** When set, rows added since then are badged "New" and removed ones can be undone. */
        baseline?: number[];
        directory: TransferListResult<TRow>;
        selected: TransferListResult<TRow>;
        /** The columns both panels show; TransferList appends the move column. */
        columns: DataTableColumn<TRow>[];
        /** What one row is called, for counts ("12 people") and accessible names. */
        noun?: TransferListNoun;
        /** The page is resolving a bulk action: the bulk buttons are disabled and show progress. */
        busy?: boolean;
        /** Rows for which this returns false cannot be chosen. Default: everything can. */
        isSelectable?: (row: TRow) => boolean;
        directoryLabel?: string;
        selectedLabel?: string;
        pageSize?: number;
        /** The row field holding the display name: names the move buttons, the New badge and the removed list, and orders new rows. */
        nameKey?: string;
        copy?: Partial<TransferListCopy>;
        /** Icon for the empty and error states. */
        icon?: Component;
    }>(),
    {
        baseline: undefined,
        busy: false,
        isSelectable: undefined,
        directoryLabel: 'Directory',
        selectedLabel: 'Selected',
        noun: () => ({ one: 'item', many: 'items' }),
        pageSize: 8,
        nameKey: 'name',
        copy: undefined,
        icon: undefined,
    },
);

const value = defineModel<number[]>({ required: true });

const emit = defineEmits<{
    directoryQuery: [event: TransferListDirectoryQuery<TFilters>];
    selectedQuery: [event: TransferListSelectedQuery<TFilters>];
    addMatching: [event: TransferListAddMatchingEvent<TFilters>];
    removeMatching: [event: TransferListRemoveMatchingEvent<TFilters>];
}>();

defineSlots<{
    [k: `cell-${string}`]: (p: { row: TRow; value: unknown }) => unknown;
    /** Rendered once per panel inside its filter bar. `update` merges a patch into that panel's filters. */
    filters?: (p: { side: TransferListSide; filters: Partial<TFilters>; update: (patch: Partial<TFilters>) => unknown }) => unknown;
}>();

const copy = computed<TransferListCopy>(() => mergeCopy(props.copy));
const stateIcon = computed<Component>(() => props.icon ?? Inbox);

const SIDES = TRANSFER_LIST_SIDES;

type Filters = Record<string, unknown>;

// ── State ────────────────────────────────────────────────────────────────────
function createSideState() {
    return {
        search: '',
        filters: {} as Filters,
        page: 1,
        /** Ticked row ids; persists across pages. */
        ticked: [] as number[],
        /** The refetch in flight was caused by a move, so it must not dim the panel. */
        silent: false,
        /** A response has landed at least once; after that a reload is never a "first load". */
        loadedOnce: false,
        /** The value the landed response was requested with; moves since then are optimistic. */
        snapshot: new Set(value.value) as ReadonlySet<number>,
    };
}
const sides = reactive({ directory: createSideState(), selected: createSideState() });

/** The value each panel's latest query was sent with; it becomes the snapshot when its response lands. */
const lastEmittedValue: Record<TransferListSide, ReadonlySet<number>> = {
    directory: new Set(value.value),
    selected: new Set(value.value),
};
const lastQuery: Partial<Record<TransferListSide, TransferListDirectoryQuery<TFilters> | TransferListSelectedQuery<TFilters>>> = {};

/** Rows seen in any response, so a row added from the directory can appear in Selected before the server confirms. */
const cache = shallowReactive(new Map<number, TRow>());
function remember(rows: TRow[]): void {
    for (const row of rows) {
        cache.set(row.id, row);
    }
}

/** Ids chosen since mount; they are pinned to the top of Selected when there is no baseline. */
const addedSinceMount = shallowRef<ReadonlySet<number>>(new Set());

const valueSet = computed(() => new Set(value.value));
const baselineSet = computed(() => new Set(props.baseline ?? []));
const pinnedIds = computed<number[]>(() =>
    props.baseline !== undefined ? value.value.filter(id => !baselineSet.value.has(id)) : value.value.filter(id => addedSinceMount.value.has(id)),
);

function nameOf(row: TRow): string {
    return String((row as Record<string, unknown>)[props.nameKey] ?? '');
}

// ── Queries ──────────────────────────────────────────────────────────────────
function baseQuery(side: TransferListSide) {
    const state = sides[side];
    return {
        ...state.filters,
        search: state.search.trim() === '' ? null : state.search.trim(),
        page: state.page,
        perPage: props.pageSize,
    };
}

/**
 * Asks the page for a panel's rows. `cause`: 'user' = search/filter/page (dims), 'move' = value changed (silent),
 * 'keep' = leave as is. Returns what the page's handler returned: the load's results.
 */
function queryPanel(side: TransferListSide, cause: 'user' | 'move' | 'keep'): unknown {
    if (cause !== 'keep') {
        sides[side].silent = cause === 'move';
    }
    lastEmittedValue[side] = new Set(value.value);
    if (side === 'directory') {
        const event = { ...baseQuery('directory'), excludeIds: [...value.value] } as TransferListDirectoryQuery<TFilters>;
        lastQuery.directory = event;

        return emit('directoryQuery', event);
    }
    const event = { ...baseQuery('selected'), ids: [...value.value], pinIds: pinnedIds.value } as TransferListSelectedQuery<TFilters>;
    lastQuery.selected = event;

    return emit('selectedQuery', event);
}

/** Search, filters and paging: the panel goes back to page 1 and the refetch dims it; answers with the refetch's results. */
function refine(side: TransferListSide, apply: () => void, keepPage = false): unknown {
    apply();
    if (!keepPage) {
        sides[side].page = 1;
    }

    return queryPanel(side, 'user');
}

function searchPanel(side: TransferListSide, query: string): unknown {
    return refine(side, () => {
        sides[side].search = query;
    });
}

function updateFilters(side: TransferListSide, patch: Partial<TFilters>): unknown {
    return refine(side, () => {
        sides[side].filters = { ...sides[side].filters, ...patch };
    });
}

function clearAll(side: TransferListSide): unknown {
    return refine(side, () => {
        sides[side].search = '';
        sides[side].filters = {};
    });
}

function goToPage(side: TransferListSide, next: number): unknown {
    return refine(
        side,
        () => {
            sides[side].page = next;
        },
        true,
    );
}

function retry(side: TransferListSide): unknown {
    if (side === 'directory' && lastQuery.directory) return emit('directoryQuery', lastQuery.directory as TransferListDirectoryQuery<TFilters>);
    if (side === 'selected' && lastQuery.selected) return emit('selectedQuery', lastQuery.selected as TransferListSelectedQuery<TFilters>);

    return undefined;
}

onMounted(() => {
    void queryPanel('directory', 'user');
    void queryPanel('selected', 'user');
});

const sameIds = (left: readonly number[], right: readonly number[]): boolean =>
    left.length === right.length && left.every((id, index) => id === right[index]);

/**
 * After an event that changes the value (a move, an undo, a bulk action, a clear): once the change is the list's value
 * (the next render, under a parent's v-model), the list's own state follows it (ticked rows that moved, the rows added
 * since mount), a page the change left empty steps back to the last page with rows, and both panels refetch silently,
 * once. Nothing when the value did not change (a bulk action that failed). It runs from those events, never from a
 * watcher: no watcher here starts a request.
 */
async function refetchAfterValueChange(before: readonly number[]): Promise<void> {
    await nextTick();
    const next = value.value;
    if (sameIds(before, next)) return;
    const nextSet = new Set(next);
    addedSinceMount.value = trackAdded(addedSinceMount.value, [...before], next);
    sides.directory.ticked = sides.directory.ticked.filter(id => !nextSet.has(id));
    sides.selected.ticked = sides.selected.ticked.filter(id => nextSet.has(id));
    await Promise.all(
        SIDES.map(side => {
            stepBackFromEmptyPage(side);

            return queryPanel(side, 'move');
        }),
    );
}

// A landed response ends the optimistic window for its panel. The result the page starts with is not
// a landing: a query composable begins as an empty, not-loading result before the first query flips it.
for (const side of SIDES) {
    remember(props[side].rows);
    watch(
        () => props[side],
        result => {
            remember(result.rows);
            if (!result.loading) {
                sides[side].snapshot = lastEmittedValue[side];
                // A failed load is not a first load that finished: retrying shows the skeleton again.
                sides[side].loadedOnce = sides[side].loadedOnce || result.error === null;
            }
        },
    );
}

// ── What each panel shows ────────────────────────────────────────────────────
const directoryOptimistic = computed(() =>
    directoryView({
        result: props.directory,
        value: valueSet.value,
        snapshot: sides.directory.snapshot,
        filtered: countActiveRefinements(sides.directory.search, sides.directory.filters) > 0,
    }),
);

const selectedOptimistic = computed(() =>
    selectedView({
        result: props.selected,
        value: valueSet.value,
        snapshot: sides.selected.snapshot,
        pinIds: new Set(pinnedIds.value),
        cache,
        page: sides.selected.page,
        pageSize: props.pageSize,
        filtered: countActiveRefinements(sides.selected.search, sides.selected.filters) > 0,
        nameOf,
    }),
);

const moveColumn = (label: string): DataTableColumn<TRow> => ({
    key: MOVE_KEY,
    label,
    width: '56px',
    align: 'right',
    headerClass: 'sr-only',
});

const panels = computed(() =>
    SIDES.map(side => {
        const result = props[side];
        const view = side === 'directory' ? directoryOptimistic.value : selectedOptimistic.value;
        const state = sides[side];
        const refinements = countActiveRefinements(state.search, state.filters);
        const filtered = refinements > 0;
        const firstLoad = result.loading && !state.loadedOnce && result.rows.length === 0;
        const total = view.total;
        // On the first load nothing has been counted yet; the value is what Selected will hold.
        const shownTotal = firstLoad && side === 'selected' && !filtered ? value.value.length : total;

        return {
            side,
            label: side === 'directory' ? props.directoryLabel : props.selectedLabel,
            rows: view.rows,
            total,
            countText: countLabel({ side, filtered, firstLoad, total: shownTotal, noun: props.noun }),
            bulkLabel: bulkLabel(side, filtered, total),
            empty: emptyStateCopy(side, filtered, total, copy.value),
            bulkDisabled: props.busy || firstLoad || result.error !== null || total === 0,
            refinements,
            filtered,
            firstLoad,
            dimmed: result.loading && !firstLoad && !state.silent,
            loading: result.loading,
            error: result.error,
            errorOnly: result.error !== null && view.rows.length === 0,
            showFilterBar: !(result.scopeTotal === 0 && !filtered && !firstLoad),
            columns: [...props.columns, moveColumn(side === 'directory' ? 'Add' : 'Remove')],
            range: rangeSummary(state.page, props.pageSize, view.rows.length, total),
        };
    }),
);

/**
 * A page that a change of the value left empty, and is not the first, steps back to the last page that has rows: what a
 * remove, an undo, a bulk action or a clear does before it refetches. Starts no request itself.
 */
function stepBackFromEmptyPage(side: TransferListSide): void {
    const result = props[side];
    const view = side === 'directory' ? directoryOptimistic.value : selectedOptimistic.value;
    const state = sides[side];
    if (state.page <= 1 || view.rows.length > 0 || result.error !== null || (result.loading && result.rows.length === 0)) return;
    state.page = Math.min(state.page, lastPageOf(view.total, props.pageSize));
}

// ── Moving ───────────────────────────────────────────────────────────────────
// The person sees the move at once (the optimistic view); the handler's promise settles once the panels' refetch has landed.
async function addIds(ids: number[]): Promise<void> {
    const fresh = ids.filter(id => !valueSet.value.has(id));
    if (fresh.length === 0) return;
    const before = value.value;
    value.value = [...value.value, ...fresh];
    await refetchAfterValueChange(before);
}

async function removeIds(ids: number[]): Promise<void> {
    const gone = new Set(ids);
    const removed = value.value.filter(id => gone.has(id)).length;
    if (removed === 0) return;
    const before = value.value;
    value.value = value.value.filter(id => !gone.has(id));
    await refetchAfterValueChange(before);
}

async function addRow(row: TRow): Promise<void> {
    cache.set(row.id, row);
    await addIds([row.id]);
}

async function removeRow(row: TRow): Promise<void> {
    await removeIds([row.id]);
}

function moveTicked(side: TransferListSide): Promise<void> {
    const ids = [...sides[side].ticked];
    sides[side].ticked = [];

    return side === 'directory' ? addIds(ids) : removeIds(ids);
}

function bulk(side: TransferListSide): unknown {
    const state = sides[side];
    const search = state.search.trim() === '' ? null : state.search.trim();
    // The page resolves the ids and sets the value; the panels refetch once it has.
    const before = value.value;
    const refetchingAfter = (answer: unknown): Promise<unknown> =>
        Promise.resolve(answer).then(async results => {
            await refetchAfterValueChange(before);

            return results;
        });
    if (side === 'directory') {
        return refetchingAfter(
            emit('addMatching', { ...state.filters, search, excludeIds: [...value.value] } as TransferListAddMatchingEvent<TFilters>),
        );
    }
    if (countActiveRefinements(state.search, state.filters) > 0) {
        return refetchingAfter(
            emit('removeMatching', { ...state.filters, search, ids: [...value.value] } as TransferListRemoveMatchingEvent<TFilters>),
        );
    }

    return removeIds([...value.value]);
}

// ── Baseline: New badges and the removed list ────────────────────────────────
function isNew(row: TRow): boolean {
    return props.baseline !== undefined && !baselineSet.value.has(row.id);
}

const removedIds = computed<number[]>(() => (props.baseline === undefined ? [] : props.baseline.filter(id => !valueSet.value.has(id))));
/** Only rows the panels have seen have a name to show; the rest are counted in "+N more". */
const removedListed = computed(() =>
    removedIds.value
        .filter(id => cache.has(id))
        .slice(0, REMOVED_LIST_LIMIT)
        .map(id => ({ id, name: nameOf(cache.get(id) as TRow) })),
);
const removedOverflow = computed(() => removedIds.value.length - removedListed.value.length);

// ── Slots ────────────────────────────────────────────────────────────────────
const slots = useSlots();
/** The cell slots the page supplied, handed on to each panel. */
const pageCellSlots = computed(() => Object.keys(slots).filter((name): name is `cell-${string}` => name.startsWith('cell-')));
</script>

<template>
    <div class="flex flex-col gap-4" data-testid="transfer-list">
        <div class="grid grid-cols-[repeat(auto-fit,minmax(320px,1fr))] gap-4">
            <TransferListPanel
                v-for="panel in panels"
                :key="panel.side"
                :panel="panel"
                :search="sides[panel.side].search"
                :filters="sides[panel.side].filters as Partial<TFilters>"
                :page="sides[panel.side].page"
                :ticked="sides[panel.side].ticked"
                :pageSize="pageSize"
                :busy="busy"
                :noun="noun"
                :nameKey="nameKey"
                :isSelectable="isSelectable"
                :isNew="isNew"
                :icon="stateIcon"
                :searchPlaceholder="copy.searchPlaceholder"
                @bulk="() => bulk(panel.side)"
                @search="(query: string) => searchPanel(panel.side, query)"
                @filters="(patch: Partial<TFilters>) => updateFilters(panel.side, patch)"
                @clearAll="() => clearAll(panel.side)"
                @page="(next: number) => goToPage(panel.side, next)"
                @retry="() => retry(panel.side)"
                @moveTicked="() => moveTicked(panel.side)"
                @add="addRow"
                @remove="removeRow"
                @update:ticked="sides[panel.side].ticked = $event"
            >
                <template v-for="name in pageCellSlots" :key="name" #[name]="slotProps">
                    <slot :name="name" v-bind="slotProps" />
                </template>
                <template v-if="$slots.filters" #filters="filterProps">
                    <slot name="filters" v-bind="filterProps" />
                </template>
            </TransferListPanel>
        </div>

        <TransferListRemoved
            v-if="baseline !== undefined && removedIds.length > 0"
            :count="removedIds.length"
            :listed="removedListed"
            :overflow="removedOverflow"
            @undo="(id: number) => addIds([id])"
            @undoAll="() => addIds(removedIds)"
        />
    </div>
</template>
