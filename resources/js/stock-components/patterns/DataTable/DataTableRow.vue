<script setup lang="ts">
/**
 * Internal sub-component — a data row (DataTableBodyRow) plus its optional expansion
 * panel for DataTable. NOT exported from index.ts. A reorderable table renders
 * DataTableBodyRow directly (it has no expansion panels), see DataTable.vue.
 */
import { computed } from 'vue';
import type { VNode } from 'vue';
import DataTableBodyRow from './DataTableBodyRow.vue';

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
    rowEligible: boolean;
    expandable: boolean;
    selected: boolean;
    active: boolean;
    expanded: boolean;
    totalColumnCount: number;
    cellPaddingClass: string;
    stickyLeftDataOffset: number;
    controlColWidthPx: number;
    cellBordersHorizontal: boolean;
    cellBordersVertical: boolean;
    hasRowClick: boolean;
    rowClass?: string;
    renderCell: (col: RowColumn, row: unknown) => VNode | string | null | undefined;
    /** Render function for the expansion panel content (only when expandable). */
    renderExpanded?: (row: unknown) => VNode | string | null | undefined;
}>();

const emit = defineEmits<{
    toggleSelection: [];
    toggleExpansion: [];
    rowClick: [];
}>();

/**
 * Stable wrapper for the expansion panel's `<component :is>`: a fresh inline function on every render would unmount and
 * remount the panel's subtree (any form or open popover inside) on every row-array swap. Its only dependency is
 * `renderExpanded` itself (one function per DataTable mount); `row` is read at call time via closure over the reactive `props`.
 */
const renderExpandedWrapper = computed<(() => VNode | string | null | undefined) | undefined>(() => {
    if (!props.renderExpanded) return undefined;
    return () => props.renderExpanded?.(props.row);
});
</script>

<template>
    <!-- Main data row -->
    <DataTableBodyRow
        :row="row"
        :rowKeyValue="rowKeyValue"
        :columns="columns"
        :selectable="selectable"
        :rowEligible="rowEligible"
        :expandable="expandable"
        :selected="selected"
        :active="active"
        :expanded="expanded"
        :cellPaddingClass="cellPaddingClass"
        :stickyLeftDataOffset="stickyLeftDataOffset"
        :controlColWidthPx="controlColWidthPx"
        :cellBordersHorizontal="cellBordersHorizontal"
        :cellBordersVertical="cellBordersVertical"
        :hasRowClick="hasRowClick"
        :rowClass="rowClass"
        :renderCell="renderCell"
        @toggleSelection="emit('toggleSelection')"
        @toggleExpansion="emit('toggleExpansion')"
        @rowClick="emit('rowClick')"
    />

    <!-- Expansion panel -->
    <tr v-if="expandable && expanded" class="border-b border-border">
        <td :colspan="totalColumnCount" class="p-0 bg-muted/20">
            <div class="px-4 py-3">
                <component :is="renderExpandedWrapper" />
            </div>
        </td>
    </tr>
</template>
