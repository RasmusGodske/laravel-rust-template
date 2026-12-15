<script setup lang="ts" generic="TRow">
/**
 * Canonical DataTable pattern — pure, presentational.
 *
 * Renders rows and columns; owns sticky layout, density, loading/empty states.
 * Emits INTENT (sort, selection, row-click) without ever mutating `rows`.
 *
 * State logic            → useDataTableState.ts
 * Cell/render helpers    → useDataTableRender.ts
 * Body row rendering     → DataTableRow.vue (non-generic sub-component)
 */
import { computed, useSlots, getCurrentInstance, toRef } from 'vue';
import { ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-vue-next';
import { cn } from '@/stock-components/lib/cn';
import { Skeleton } from '@/stock-components/primitives/Skeleton';
import { Checkbox } from '@/stock-components/primitives/Checkbox';
import { Button } from '@/stock-components/primitives/Button';
import { Pagination } from '@/stock-components/patterns/Pagination';
import type { PaginationLink } from '@/stock-components/patterns/Pagination';
import { Sortable } from '@/stock-components/primitives/Sortable';
import DataTableRow from './DataTableRow.vue';
import DataTableBodyRow from './DataTableBodyRow.vue';
import { useDataTableState } from './useDataTableState';
import { hasHeaderSlot, hasTotalSlot, hasAnyTotalSlot, alignClass, buildRenderCell, buildRenderExpanded } from './useDataTableRender';
import {
    tableContainer,
    tableBase,
    tableFixed,
    theadBase,
    thBase,
    thSticky,
    thStickyColumn,
    thControl,
    tbodyBase,
    tdBase,
    tdComfortable,
    tdCompact,
    tdStickyLeft,
    tdStickyRight,
    tdControl,
    cellBorderBottom,
    cellBorderRight,
    sortButton,
    sortButtonActive,
    emptyCell,
    controlColWidth,
    CONTROL_COL_WIDTH_PX,
    tfootBase,
    tdFooter,
    tableFooter,
} from './DataTable.styles';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

// ── Column descriptor (defined here; NOT from @/types/*) ──────────────────────
export interface DataTableColumn<T> {
    key: keyof T | (string & {});
    label: string;
    align?: 'left' | 'right' | 'center';
    width?: string;
    nowrap?: boolean;
    sticky?: 'left' | 'right';
    sortable?: boolean;
    /**
     * Opt-in, per-column: removes this column's body `<td>`
     * padding entirely. For a cell component that owns its own internal
     * spacing and needs its fill/ring/selection treatment to reach the
     * table cell's actual boundary rather than sitting inset within the
     * td's padding (D46's simulation grid: "the cell is selected", not
     * "the content is selected"). Off by default so every existing
     * DataTable consumer renders unchanged with zero prop changes
     * (canonical-component-api.md: migration is a visual no-op). Header
     * cells are unaffected — only the body `<td>` opts out.
     */
    flush?: boolean;
    /**
     * Optional class(es) applied to the header LABEL — additive, not a
     * replacement. Unlike the `header-{key}` slot (a full custom-render
     * escape hatch that drops the sortable button entirely), `headerClass`
     * styles the label text inside whichever header DataTable already
     * renders (the sortable button OR the plain label), so a column can be
     * styled (e.g. `font-bold`) and stay sortable. Undefined by default —
     * every existing consumer renders unchanged.
     */
    headerClass?: string;
}

// ── Props ─────────────────────────────────────────────────────────────────────
/** The page's sort handler; a prop holds a list of them when a parent merges its own listener in. */

const props = withDefaults(
    defineProps<{
        rows: TRow[];
        columns: DataTableColumn<TRow>[];
        rowKey?: keyof TRow | ((row: TRow) => string | number);
        layout?: 'auto' | 'fixed';
        density?: 'comfortable' | 'compact';
        loading?: boolean;
        skeletonRows?: number;
        selectable?: boolean;
        /**
         * Per-row eligibility predicate. When `selectable` is true and this prop is
         * provided, only rows for which the predicate returns `true` receive a checkbox.
         * Ineligible rows render an empty checkbox cell (no checkbox shown).
         *
         * Select-all and indeterminate state are scoped to the eligible visible rows.
         * When omitted, all rows are selectable (fully backward-compatible).
         */
        rowSelectable?: (row: TRow) => boolean;
        expandable?: boolean;
        sort?: { key: string; dir: 'asc' | 'desc' } | null;
        /**
         * Optional pagination. When provided, the canonical `Pagination` pattern
         * is rendered in a footer below the table; it self-hides on a single page.
         *   - Laravel paginator `links` array: links mode (navigates).
         *   - `{ page, perPage, total }`: controlled mode — renders buttons and
         *     calls `@page`, so a table that loads its own data can page
         *     without changing the page address. No summary text: that is
         *     TablePanelFooter's job.
         *
         * First sanctioned pattern→pattern composition: DataTable → Pagination.
         */
        pagination?: PaginationLink[] | { page: number; perPage: number; total: number };
        /**
         * Row/header bottom border — the horizontal grid lines. On by default,
         * matching every existing DataTable's baseline look with zero prop
         * changes; set to false for a borderless-between-rows layout (pair
         * with `cellBordersVertical` for vertical-only separators).
         */
        cellBordersHorizontal?: boolean;
        /**
         * Per-cell right border — the vertical grid lines, including sticky/
         * control columns. Off by default; opt in for dense matrices where
         * adjacent columns need to stay visually distinct (e.g. a simulation
         * grid). Combine with `cellBordersHorizontal` for a full cell grid.
         */
        cellBordersVertical?: boolean;
        /**
         * Key of the page's active row — the one whose detail is currently
         * open (e.g. in a side panel), compared against each row's key via
         * `rowKey`. The page owns the value, usually setting it in
         * `@row-click`. NOT selection: `selectedKeys` is the checkbox set,
         * this is at most one highlighted row, announced as
         * `aria-current="true"`. `null` (default) highlights nothing.
         */
        activeRowKey?: string | number | null;
        /**
         * Opt-in: the header checkbox stands for EVERY row the host's filter
         * matches, on every page, not only the visible rows. The table knows
         * only its page, so the host owns the matching set and answers two
         * intents (`select-all-matching` / `clear-all-matching`); the header
         * then never mutates `selectedKeys` itself. Row checkboxes and
         * `rowSelectable` are unchanged. Off by default — every existing
         * table keeps the visible-rows behaviour.
         */
        selectAcrossPages?: boolean;
        /** With `selectAcrossPages`: every matching row is selected — header checked. */
        allMatchingSelected?: boolean;
        /** With `selectAcrossPages`: some, not all, matching rows are selected — header indeterminate. */
        someMatchingSelected?: boolean;
        /** With `selectAcrossPages`: the host is resolving the matching set — header disabled. */
        selectAllBusy?: boolean;
        /** With `selectAcrossPages`: nothing matches, so there is nothing to select — header disabled. */
        selectAllDisabled?: boolean;
        /** Extra class(es) for a row's `<tr>`, decided by the page per row (a row with errors drawn red). Additive: the table's own row look stays. */
        rowClass?: (row: TRow) => string | undefined;
        /**
         * Opt-in: a person drags a row by the handle at its start to put it elsewhere (it ends in `reorder` with the rows in
         * their new order; the table never changes `rows` itself). For a table with no `expandable` rows and no `loading`
         * state to drag in.
         */
        reorderable?: boolean;
    }>(),
    {
        rowKey: 'id' as keyof TRow,
        layout: 'auto',
        density: 'comfortable',
        loading: false,
        skeletonRows: 5,
        selectable: false,
        rowSelectable: undefined,
        expandable: false,
        sort: null,
        pagination: undefined,
        cellBordersHorizontal: true,
        cellBordersVertical: false,
        activeRowKey: null,
        selectAcrossPages: false,
        allMatchingSelected: false,
        someMatchingSelected: false,
        selectAllBusy: false,
        selectAllDisabled: false,
        rowClass: undefined,
        reorderable: false,
    },
);

// ── Models ────────────────────────────────────────────────────────────────────
const selectedKeys = defineModel<(string | number)[]>('selectedKeys', { default: () => [] });
const expandedKeys = defineModel<(string | number)[]>('expandedKeys', { default: () => [] });

// ── Emits ─────────────────────────────────────────────────────────────────────
const emit = defineEmits<{
    rowClick: [row: TRow];
    'select-all-matching': [];
    'clear-all-matching': [];
    reorder: [rows: TRow[]];
    sort: [key: string, dir: 'asc' | 'desc'];
    page: [page: number];
}>();

// ── Slots ─────────────────────────────────────────────────────────────────────
defineSlots<{
    [k: `cell-${string}`]: (p: { row: TRow; value: unknown }) => unknown;
    [k: `header-${string}`]: (p: { column: DataTableColumn<TRow> }) => unknown;
    [k: `total-${string}`]: (p: { column: DataTableColumn<TRow> }) => unknown;
    expanded?: (p: { row: TRow }) => unknown;
    empty?: () => unknown;
}>();

const slots = useSlots();
const instance = getCurrentInstance();

// ── Row key ───────────────────────────────────────────────────────────────────

function getRowKey(row: TRow): string | number {
    const key = props.rowKey;
    if (typeof key === 'function') return key(row);
    return row[key as keyof TRow] as string | number;
}

// ── Computed ──────────────────────────────────────────────────────────────────

const cellPaddingClass = computed(() => (props.density === 'compact' ? tdCompact : tdComfortable));

const cellBorderBottomClass = computed(() => (props.cellBordersHorizontal ? cellBorderBottom : ''));
const cellBorderRightClass = computed(() => (props.cellBordersVertical ? cellBorderRight : ''));

const tableClass = computed(() => cn(tableBase, props.layout === 'fixed' ? tableFixed : ''));

const visibleKeys = computed<(string | number)[]>(() => props.rows.map(row => getRowKey(row)));

/**
 * The subset of visible keys that are eligible for selection.
 * When `rowSelectable` is absent all rows are eligible (identity behaviour).
 */
const eligibleKeys = computed<(string | number)[]>(() => {
    if (!props.rowSelectable) return visibleKeys.value;
    return props.rows.filter(row => props.rowSelectable!(row)).map(row => getRowKey(row));
});

const totalColumnCount = computed<number>(() => {
    let count = props.columns.length;
    if (props.reorderable) count++;
    if (props.selectable) count++;
    if (props.expandable) count++;
    return count;
});

/**
 * The row-shaped column descriptors passed down to each `DataTableRow` —
 * computed here (not built inline in the template) so the array/object
 * identity it produces stays stable across renders that don't change
 * `columns` itself. `DataTableRow`'s own cell-render memoization (an open
 * ContextMenu must survive a `rows`-only props swap) keys
 * off THIS reference staying stable across such a swap; building it inline
 * with `.map()` in the template would hand every `DataTableRow` a
 * brand-new `columns` array (and brand-new column objects) on every
 * render, including ones triggered only by `rows` changing, defeating
 * that memoization one level down.
 */
const rowColumns = computed(() =>
    props.columns.map(c => ({ key: String(c.key), align: c.align, nowrap: c.nowrap, sticky: c.sticky, width: c.width, flush: c.flush })),
);

/**
 * The drag-handle column of a reorderable table: one entry, or none. It is a list (`v-for`) rather than a `v-if` so a
 * table that is not reorderable draws exactly the markup it always drew (a `v-if` leaves a comment node behind).
 */
const handleColumns = computed<string[]>(() => (props.reorderable ? ['handle'] : []));

/** Whether any `#total-{key}` slot was supplied — drives the totals <tfoot>. */
const hasTotals = computed<boolean>(() => hasAnyTotalSlot(slots));

const stickyLeftDataOffset = computed<number>(() => {
    let offset = 0;
    if (props.selectable) offset += CONTROL_COL_WIDTH_PX;
    if (props.expandable) offset += CONTROL_COL_WIDTH_PX;
    return offset;
});

/**
 * Whether the parent has bound a @row-click listener. `defineEmits` strips
 * `onRowClick` from $attrs, so check the vnode props before the strip step.
 */
const hasRowClick = computed<boolean>(() => {
    const vnodeProps = instance?.vnode?.props ?? {};
    return 'onRowClick' in vnodeProps;
});

// ── State (selection, expansion, sort) ───────────────────────────────────────

const {
    allVisibleSelected,
    someVisibleSelected,
    toggleSelectAll,
    toggleRowSelection,
    toggleExpansion,
    handleSort,
    isSortedAsc,
    isSortedDesc,
    isActiveSortCol,
} = useDataTableState({
    visibleKeys,
    eligibleKeys,
    selectedKeys,
    expandedKeys,
    sort: toRef(() => props.sort),
    onSort: (key, dir) => emit('sort', key, dir),
});

// ── Header checkbox: visible rows, or the host's matching set ─────────────────

const headerChecked = computed(() => (props.selectAcrossPages ? props.allMatchingSelected : allVisibleSelected.value));
const headerIndeterminate = computed(() =>
    props.selectAcrossPages ? !props.allMatchingSelected && props.someMatchingSelected : someVisibleSelected.value,
);
const headerDisabled = computed(() => props.selectAcrossPages && (props.selectAllBusy || props.selectAllDisabled));

function onHeaderToggle(): void {
    if (!props.selectAcrossPages) {
        toggleSelectAll();
        return;
    }
    if (headerDisabled.value) return;
    if (props.allMatchingSelected) emit('clear-all-matching');
    else emit('select-all-matching');
}

// ── Cell / expansion renderers (delegated to useDataTableRender) ───────────────

const renderCell = buildRenderCell<TRow>(slots);
const renderExpanded = buildRenderExpanded<TRow>(slots);

// ── Aria-sort helper ──────────────────────────────────────────────────────────

function ariaSortValue(col: DataTableColumn<TRow>): 'ascending' | 'descending' | 'none' | undefined {
    if (!col.sortable) return undefined;
    if (!isActiveSortCol(String(col.key))) return 'none';
    return isSortedAsc(String(col.key)) ? 'ascending' : 'descending';
}

const t = useInjectedTranslate();
</script>

<template>
    <div>
        <div :class="tableContainer">
            <table :class="tableClass">
                <!-- ── Head ─────────────────────────────────────────────────── -->
                <thead :class="theadBase">
                    <tr>
                        <th
                            v-for="handle in handleColumns"
                            :key="handle"
                            :class="cn(thBase, 'px-1 py-3', cellBorderBottomClass, cellBorderRightClass)"
                            scope="col"
                        >
                            <span class="sr-only">{{ t('stock-data-table-reorder') }}</span>
                        </th>

                        <!-- Select-all control column header (always frozen-left + sticky top) -->
                        <th
                            v-if="selectable"
                            :class="cn(thBase, thControl, cellPaddingClass, controlColWidth, cellBorderBottomClass, cellBorderRightClass)"
                            scope="col"
                        >
                            <Checkbox
                                :modelValue="headerChecked"
                                :indeterminate="headerIndeterminate"
                                :disabled="headerDisabled"
                                :aria-label="t('stock-data-table-select-all-rows')"
                                @update:modelValue="onHeaderToggle"
                            />
                        </th>

                        <!-- Expand control column header (frozen-left + sticky top) -->
                        <th
                            v-if="expandable"
                            :class="
                                cn(
                                    thBase,
                                    cellPaddingClass,
                                    controlColWidth,
                                    'sticky top-0 bg-background',
                                    cellBorderBottomClass,
                                    cellBorderRightClass,
                                )
                            "
                            :style="selectable ? `left: ${CONTROL_COL_WIDTH_PX}px; z-index: 30` : 'left: 0; z-index: 30'"
                            scope="col"
                            :aria-label="t('stock-data-table-expand-row')"
                        />

                        <!-- Data column headers -->
                        <th
                            v-for="col in columns"
                            :key="String(col.key)"
                            :class="
                                cn(
                                    thBase,
                                    cellPaddingClass,
                                    alignClass(col.align),
                                    col.nowrap ? 'whitespace-nowrap' : '',
                                    col.sticky === 'left'
                                        ? cn(thStickyColumn, 'sticky start-0')
                                        : col.sticky === 'right'
                                          ? cn(thStickyColumn, 'sticky end-0')
                                          : thSticky,
                                    cellBorderBottomClass,
                                    cellBorderRightClass,
                                )
                            "
                            :style="[col.sticky === 'left' ? `left: ${stickyLeftDataOffset}px` : '', col.width ? `width: ${col.width}` : '']"
                            :aria-sort="ariaSortValue(col)"
                            scope="col"
                        >
                            <slot v-if="hasHeaderSlot(col, slots)" :name="`header-${String(col.key)}`" :column="col" />
                            <Button
                                v-else-if="col.sortable"
                                variant="link"
                                size="inline"
                                :class="cn(sortButton, isActiveSortCol(String(col.key)) && sortButtonActive)"
                                @click="handleSort(String(col.key))"
                            >
                                <span :class="col.headerClass">{{ col.label }}</span>
                                <ArrowUp v-if="isSortedAsc(String(col.key))" class="size-3" aria-hidden="true" />
                                <ArrowDown v-else-if="isSortedDesc(String(col.key))" class="size-3" aria-hidden="true" />
                                <ArrowUpDown v-else class="size-3 opacity-40" aria-hidden="true" />
                            </Button>
                            <span v-else :class="col.headerClass">{{ col.label }}</span>
                        </th>
                    </tr>
                </thead>

                <!-- ── Body ─────────────────────────────────────────────────── -->
                <Sortable
                    v-if="reorderable && !loading && rows.length > 0"
                    tag="tbody"
                    :class="tbodyBase"
                    :modelValue="rows"
                    :itemKey="getRowKey"
                    handle=".drag-handle"
                    :animation="200"
                    ghostClass="opacity-50"
                    chosenClass="bg-muted"
                    @update:modelValue="emit('reorder', $event)"
                >
                    <template #item="{ element: row }">
                        <DataTableBodyRow
                            :row="row"
                            :rowKeyValue="getRowKey(row)"
                            :columns="rowColumns"
                            :selectable="selectable"
                            :rowEligible="!rowSelectable || rowSelectable(row)"
                            :expandable="false"
                            :selected="selectedKeys.includes(getRowKey(row))"
                            :active="activeRowKey !== null && activeRowKey === getRowKey(row)"
                            :expanded="false"
                            :cellPaddingClass="cellPaddingClass"
                            :stickyLeftDataOffset="stickyLeftDataOffset"
                            :controlColWidthPx="CONTROL_COL_WIDTH_PX"
                            :cellBordersHorizontal="cellBordersHorizontal"
                            :cellBordersVertical="cellBordersVertical"
                            :hasRowClick="hasRowClick"
                            :rowClass="rowClass?.(row)"
                            :renderCell="renderCell"
                            :reorderable="true"
                            @toggleSelection="toggleRowSelection(getRowKey(row))"
                            @rowClick="emit('rowClick', row)"
                        />
                    </template>
                </Sortable>
                <tbody v-else :class="tbodyBase">
                    <!-- Loading skeletons -->
                    <template v-if="loading">
                        <tr v-for="i in skeletonRows" :key="`skeleton-${i}`" class="border-b border-border">
                            <td v-for="handle in handleColumns" :key="handle" :class="cn(tdBase, 'px-1 py-4')" />
                            <td
                                v-if="selectable"
                                :class="cn(tdBase, cellPaddingClass, 'sticky start-0 z-20 bg-background', controlColWidth, cellBorderRightClass)"
                            >
                                <Skeleton class="h-4 w-4 rounded" />
                            </td>
                            <td
                                v-if="expandable"
                                :class="cn(tdBase, cellPaddingClass, 'sticky bg-background', controlColWidth, cellBorderRightClass)"
                                :style="selectable ? `left: ${CONTROL_COL_WIDTH_PX}px; z-index: 20` : 'left: 0; z-index: 20'"
                            >
                                <Skeleton class="h-4 w-4 rounded" />
                            </td>
                            <td v-for="col in columns" :key="`sk-${String(col.key)}`" :class="cn(tdBase, cellPaddingClass, cellBorderRightClass)">
                                <Skeleton class="h-4 rounded" :class="col.align === 'right' ? 'ms-auto w-16' : 'w-24'" />
                            </td>
                        </tr>
                    </template>

                    <!-- Empty state -->
                    <template v-else-if="rows.length === 0">
                        <tr>
                            <td :colspan="totalColumnCount" :class="emptyCell">
                                <slot name="empty">{{ t('stock-data-table-no-results') }}</slot>
                            </td>
                        </tr>
                    </template>

                    <!-- Data rows (delegated to DataTableRow sub-component) -->
                    <template v-else>
                        <DataTableRow
                            v-for="row in rows"
                            :key="getRowKey(row)"
                            :row="row"
                            :columns="rowColumns"
                            :rowKeyValue="getRowKey(row)"
                            :selectable="selectable"
                            :rowEligible="!rowSelectable || rowSelectable(row)"
                            :expandable="expandable"
                            :selected="selectedKeys.includes(getRowKey(row))"
                            :active="activeRowKey !== null && activeRowKey === getRowKey(row)"
                            :expanded="expandedKeys.includes(getRowKey(row))"
                            :totalColumnCount="totalColumnCount"
                            :cellPaddingClass="cellPaddingClass"
                            :stickyLeftDataOffset="stickyLeftDataOffset"
                            :controlColWidthPx="CONTROL_COL_WIDTH_PX"
                            :cellBordersHorizontal="cellBordersHorizontal"
                            :cellBordersVertical="cellBordersVertical"
                            :hasRowClick="hasRowClick"
                            :rowClass="rowClass?.(row)"
                            :renderCell="renderCell"
                            :renderExpanded="renderExpanded"
                            @toggleSelection="toggleRowSelection(getRowKey(row))"
                            @toggleExpansion="toggleExpansion(getRowKey(row))"
                            @rowClick="emit('rowClick', row)"
                        />
                    </template>
                </tbody>

                <!-- ── Totals (footer) ──────────────────────────────────────── -->
                <tfoot v-if="hasTotals && !loading && rows.length > 0" :class="tfootBase">
                    <tr>
                        <!-- Select control column placeholder -->
                        <td v-if="selectable" :class="cn(tdBase, cellPaddingClass, tdControl, controlColWidth, tdFooter, cellBorderRightClass)" />

                        <!-- Expand control column placeholder -->
                        <td
                            v-if="expandable"
                            :class="cn(tdBase, cellPaddingClass, 'sticky bg-background', controlColWidth, tdFooter, cellBorderRightClass)"
                            :style="selectable ? `left: ${CONTROL_COL_WIDTH_PX}px; z-index: 20` : 'left: 0; z-index: 20'"
                        />

                        <!-- Totals per data column -->
                        <td
                            v-for="col in columns"
                            :key="`total-${String(col.key)}`"
                            :class="
                                cn(
                                    tdBase,
                                    cellPaddingClass,
                                    tdFooter,
                                    alignClass(col.align),
                                    col.nowrap ? 'whitespace-nowrap' : '',
                                    col.sticky === 'left' ? tdStickyLeft : col.sticky === 'right' ? tdStickyRight : '',
                                    cellBorderRightClass,
                                )
                            "
                            :style="[col.sticky === 'left' ? `left: ${stickyLeftDataOffset}px` : '', col.width ? `width: ${col.width}` : '']"
                        >
                            <slot v-if="hasTotalSlot(col, slots)" :name="`total-${String(col.key)}`" :column="col" />
                        </td>
                    </tr>
                </tfoot>
            </table>
        </div>
        <Pagination v-if="Array.isArray(pagination)" :links="pagination" :class="tableFooter" />
        <Pagination
            v-else-if="pagination"
            :page="pagination.page"
            :perPage="pagination.perPage"
            :total="pagination.total"
            :class="tableFooter"
            @page="emit('page', $event)"
        />
    </div>
</template>
