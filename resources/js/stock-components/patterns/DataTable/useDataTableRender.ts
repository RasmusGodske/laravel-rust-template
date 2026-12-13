/**
 * Internal composable — cell/expansion render helpers for DataTable.
 * Not exported from index.ts.
 *
 * These helpers bridge the generic `TRow` boundary: DataTable.vue (generic) calls
 * these to build the `renderCell` / `renderExpanded` functions it passes as props
 * to the non-generic DataTableRow sub-component.
 *
 * @internal
 */
import type { Slots, VNode } from 'vue';
import type { DataTableColumn } from './DataTable.vue';
import { alignLeft, alignRight, alignCenter } from './DataTable.styles';

/** Resolve the cell value for a column from the given row (unknown → TRow cast at call site). */
function getCellValue<T>(col: DataTableColumn<T>, row: T): unknown {
    const k = col.key as keyof T;
    if (k in (row as object)) return row[k];
    return undefined;
}

/** True if the caller supplied a `#cell-{key}` slot for this column. */
function hasCellSlot(col: { key: string | number | symbol }, slots: Slots): boolean {
    return `cell-${String(col.key)}` in slots;
}

/** True if the caller supplied a `#header-{key}` slot for this column. */
export function hasHeaderSlot(col: { key: string | number | symbol }, slots: Slots): boolean {
    return `header-${String(col.key)}` in slots;
}

/** True if the caller supplied a `#total-{key}` slot for this column. */
export function hasTotalSlot(col: { key: string | number | symbol }, slots: Slots): boolean {
    return `total-${String(col.key)}` in slots;
}

/** True if the caller supplied any `#total-{key}` slot — drives whether the <tfoot> renders. */
export function hasAnyTotalSlot(slots: Slots): boolean {
    return Object.keys(slots).some(name => name.startsWith('total-'));
}

/** Tailwind text-align class for a column's `align` value. */
export function alignClass(align?: 'left' | 'right' | 'center'): string {
    if (align === 'right') return alignRight;
    if (align === 'center') return alignCenter;
    return alignLeft;
}

/**
 * Build the `renderCell` function passed to DataTableRow as a prop.
 * Called once per DataTable mount; the returned function is called once per
 * (row × column) during render.
 *
 * @param slots The DataTable's slot map (from `useSlots()`)
 */
export function buildRenderCell<TRow>(slots: Slots): (col: { key: string }, row: unknown) => VNode | string | null {
    return function renderCell(col: { key: string }, row: unknown): VNode | string | null {
        const typedCol = col as DataTableColumn<TRow>;
        const typedRow = row as TRow;

        if (hasCellSlot(col, slots)) {
            const slotFn = slots[`cell-${col.key}`];
            if (slotFn) {
                const value = getCellValue(typedCol, typedRow);
                return slotFn({ row: typedRow, value }) as unknown as VNode;
            }
        }

        const value = getCellValue(typedCol, typedRow);
        return value != null ? String(value) : null;
    };
}

/**
 * Build the `renderExpanded` function passed to DataTableRow as a prop.
 */
export function buildRenderExpanded<TRow>(slots: Slots): (row: unknown) => VNode | string | null {
    return function renderExpanded(row: unknown): VNode | string | null {
        const slotFn = slots['expanded'];
        if (slotFn) return slotFn({ row: row as TRow }) as unknown as VNode;
        return null;
    };
}
