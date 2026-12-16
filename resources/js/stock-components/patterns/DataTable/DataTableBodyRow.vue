<script setup lang="ts">
import { directionalIcon } from '@/stock-components/lib/directionalIcon';
/**
 * Internal sub-component — renders a single data row: exactly one <tr>, with no
 * fragment around it. A reorderable table needs that: the Sortable finds each row
 * from the element its item renders, which a fragment (a row plus its expansion
 * panel) would not give. DataTableRow adds the expansion panel for every other
 * table. NOT exported from index.ts.
 *
 * Uses `unknown` for the row type because Vue generic SFCs cannot be
 * composed inside non-generic parents with slot forwarding. The parent
 * (DataTable.vue) passes typed callbacks for rendering cell content, keeping
 * the type boundary at DataTable.vue's boundary.
 */
import { computed } from 'vue';
import { ChevronDown, ChevronRight } from 'lucide-vue-next';
import { cn } from '@/stock-components/lib/cn';
import { Checkbox } from '@/stock-components/primitives/Checkbox';
import type { VNode } from 'vue';
import {
    trBase,
    trClickable,
    trSelected,
    trActive,
    tdBase,
    tdStickyLeft,
    tdStickyRight,
    tdStickyActive,
    tdControl,
    controlColWidth,
    cellBorderBottom,
    cellBorderRight,
} from './DataTable.styles';
import { useInjectedTranslate } from '@/stock-components/lib/generated';


/** Column descriptor (same shape; duplicated to avoid generic cross-boundary import issues). */
interface RowColumn {
    key: string;
    align?: 'left' | 'right' | 'center';
    nowrap?: boolean;
    sticky?: 'left' | 'right';
    width?: string;
    /** Opt-in — removes this column's `<td>` padding; see `DataTable.vue`'s `DataTableColumn.flush` docblock. */
    flush?: boolean;
}

const props = defineProps<{
    row: unknown;
    rowKeyValue: string | number;
    columns: RowColumn[];
    selectable: boolean;
    /**
     * Whether this specific row is eligible for selection.
     * `true` → renders a checkbox; `false` → renders an empty cell (placeholder).
     * Only relevant when `selectable` is true.
     */
    rowEligible: boolean;
    expandable: boolean;
    selected: boolean;
    /**
     * Whether this row is the page's active row (DataTable's `activeRowKey`).
     * Not selection — a single page-owned highlight, announced via
     * `aria-current` rather than `aria-selected`.
     */
    active: boolean;
    expanded: boolean;
    cellPaddingClass: string;
    stickyLeftDataOffset: number;
    controlColWidthPx: number;
    /** Mirrors DataTable's `cellBordersHorizontal` prop — this row's bottom divider. */
    cellBordersHorizontal: boolean;
    /** Mirrors DataTable's `cellBordersVertical` prop — a right border on every cell in this row. */
    cellBordersVertical: boolean;
    hasRowClick: boolean;
    /** Extra class(es) for this row's `<tr>`, from DataTable's `rowClass` (a row the page flags, such as one with errors). */
    rowClass?: string;
    /** Render function for a cell, returns a VNode or string. */
    renderCell: (col: RowColumn, row: unknown) => VNode | string | null | undefined;
    /** A reorderable table: the row starts with the handle a person drags it by. */
    reorderable?: boolean;
}>();
const t = useInjectedTranslate();

const emit = defineEmits<{
    toggleSelection: [];
    toggleExpansion: [];
    rowClick: [];
}>();

/**
 * Stable per-column render wrappers for the `<component :is>` below.
 *
 * The previous `:is="() => renderCell(col, row)"` created a BRAND-NEW inline
 * function on every render. Vue's dynamic-component patching treats a
 * changed function identity as swapping to an unrelated component type —
 * so every re-render (e.g. a parent props swap where `row` is a freshly
 * built object, even one containing identical data) unmounted and remounted
 * the ENTIRE cell subtree, destroying any state a cell's own descendants
 * own (an open ContextMenu).
 *
 * Keyed by `col.key` and rebuilt only when `columns` changes (not on every
 * `row` swap — `columns` is referentially stable across a rows-only refetch
 * for every known caller), this keeps each `:is` value's identity stable
 * across re-renders of the SAME column. Each wrapper still reads the
 * CURRENT `props.row`/`col` at call time via closure over the reactive
 * `props` object (not a captured snapshot) — Vue invokes a functional
 * component's render function fresh on every render regardless of the
 * function's own identity, so correctness is unaffected; only the
 * unnecessary remount is gone.
 */
const cellRenderersByKey = computed<Map<string, () => VNode | string | null | undefined>>(() => {
    const map = new Map<string, () => VNode | string | null | undefined>();
    for (const col of props.columns) {
        map.set(col.key, () => props.renderCell(col, props.row));
    }
    return map;
});

// One handle cell, or none: a list rather than a `v-if`, so a row that is not reorderable draws the markup it always drew.
const handleCells = computed<string[]>(() => (props.reorderable ? ['handle'] : []));

function alignClass(align?: 'left' | 'right' | 'center'): string {
    if (align === 'right') return 'text-right';
    if (align === 'center') return 'text-center';
    return 'text-left';
}

function onKeyDown(event: KeyboardEvent): void {
    if (!props.hasRowClick) return;
    if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        emit('rowClick');
    }
}

function stopProp(event: Event): void {
    event.stopPropagation();
}
</script>

<template>
    <tr
        :class="
            cn(trBase, cellBordersHorizontal && cellBorderBottom, hasRowClick && trClickable, selected && trSelected, active && trActive, rowClass)
        "
        :tabindex="hasRowClick ? 0 : undefined"
        :aria-selected="selectable ? selected : undefined"
        :aria-current="active ? 'true' : undefined"
        @click="hasRowClick ? emit('rowClick') : undefined"
        @keydown="onKeyDown"
    >
        <td v-for="handle in handleCells" :key="handle" :class="cn(tdBase, 'px-1 py-4 text-center', cellBordersVertical && cellBorderRight)">
            <div class="drag-handle flex items-center justify-center cursor-grab active:cursor-grabbing px-1 py-2 hover:bg-muted rounded">
                <svg class="size-4 text-muted-foreground" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                    <path
                        d="M3 4a1 1 0 011-1h.01a1 1 0 110 2H4a1 1 0 01-1-1zM3 8a1 1 0 011-1h.01a1 1 0 110 2H4a1 1 0 01-1-1zM3 12a1 1 0 011-1h.01a1 1 0 110 2H4a1 1 0 01-1-1zM3 16a1 1 0 011-1h.01a1 1 0 110 2H4a1 1 0 01-1-1zM7 4a1 1 0 011-1h.01a1 1 0 110 2H8a1 1 0 01-1-1zM7 8a1 1 0 011-1h.01a1 1 0 110 2H8a1 1 0 01-1-1zM7 12a1 1 0 011-1h.01a1 1 0 110 2H8a1 1 0 01-1-1zM7 16a1 1 0 011-1h.01a1 1 0 110 2H8a1 1 0 01-1-1z"
                    />
                </svg>
            </div>
        </td>

        <!-- Select checkbox — only eligible rows get a checkbox; ineligible rows get an empty cell -->
        <td
            v-if="selectable"
            :class="cn(tdBase, cellPaddingClass, tdControl, controlColWidth, cellBordersVertical && cellBorderRight, active && tdStickyActive)"
            @click="stopProp"
        >
            <Checkbox
                v-if="rowEligible"
                :modelValue="selected"
                :aria-label="t('stock-data-table-body-row-select-row', { row: rowKeyValue })"
                @update:modelValue="emit('toggleSelection')"
            />
        </td>

        <!-- Expand toggle -->
        <td
            v-if="expandable"
            :class="
                cn(
                    tdBase,
                    cellPaddingClass,
                    'sticky bg-background',
                    controlColWidth,
                    cellBordersVertical && cellBorderRight,
                    active && tdStickyActive,
                )
            "
            :style="selectable ? `left: ${controlColWidthPx}px; z-index: 20` : 'left: 0; z-index: 20'"
            @click="stopProp"
        >
            <button
                type="button"
                class="inline-flex items-center justify-center size-6 rounded hover:bg-muted transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                :aria-expanded="expanded"
                :aria-label="expanded ? t('stock-data-table-body-row-collapse-row') : t('stock-data-table-body-row-expand-row')"
                @click="emit('toggleExpansion')"
            >
                <ChevronDown v-if="expanded" class="size-4" aria-hidden="true" />
                <ChevronRight :class="directionalIcon" v-else class="size-4" aria-hidden="true" />
            </button>
        </td>

        <!-- Data cells -->
        <td
            v-for="col in columns"
            :key="col.key"
            :class="
                cn(
                    tdBase,
                    col.flush ? '' : cellPaddingClass,
                    alignClass(col.align),
                    col.nowrap ? 'whitespace-nowrap' : '',
                    col.sticky === 'left'
                        ? tdStickyLeft
                        : col.sticky === 'right'
                          ? tdStickyRight
                          : // A flush cell's content fills the td via `absolute inset-0` — a
                            // percentage/h-full child doesn't reliably resolve against a <td> whose height
                            // comes from row-stretching rather than an explicit height (a real CSS table
                            // quirk, confirmed in-browser). `relative` here gives that absolutely-positioned
                            // child a containing block. Sticky columns already provide one via `position:
                            // sticky`, so this only applies in the non-sticky branch.
                            col.flush
                            ? 'relative'
                            : '',
                    cellBordersVertical && cellBorderRight,
                    active && col.sticky && tdStickyActive,
                )
            "
            :style="[col.sticky === 'left' ? `left: ${stickyLeftDataOffset}px` : '', col.width ? `width: ${col.width}` : '']"
        >
            <component :is="cellRenderersByKey.get(col.key)" />
        </td>
    </tr>
</template>
