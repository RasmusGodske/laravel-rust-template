/**
 * Internal composable — encapsulates selection, expansion, and sort-emit
 * state for DataTable. Not exported from index.ts.
 *
 * @internal
 */
import { computed } from 'vue';
import type { Ref } from 'vue';

interface UseDataTableStateOptions {
    visibleKeys: Ref<(string | number)[]>;
    /**
     * Subset of `visibleKeys` that are eligible for selection.
     * When `rowSelectable` is provided by the caller, this is the pre-filtered
     * set; when omitted, it equals `visibleKeys` (all rows eligible).
     */
    eligibleKeys: Ref<(string | number)[]>;
    selectedKeys: Ref<(string | number)[]>;
    expandedKeys: Ref<(string | number)[]>;
    sort: Ref<{ key: string; dir: 'asc' | 'desc' } | null>;
    onSort: (key: string, dir: 'asc' | 'desc') => unknown;
}

export function useDataTableState({ eligibleKeys, selectedKeys, expandedKeys, sort, onSort }: UseDataTableStateOptions) {
    // ── Selection ──────────────────────────────────────────────────────────
    //
    // All selection math (select-all, indeterminate, toggle-all) is scoped to
    // `eligibleKeys`. When no `rowSelectable` predicate is provided by the
    // caller, eligibleKeys === visibleKeys (fully backward-compatible).

    const allVisibleSelected = computed<boolean>(() => {
        if (eligibleKeys.value.length === 0) return false;
        return eligibleKeys.value.every(k => selectedKeys.value.includes(k));
    });

    const someVisibleSelected = computed<boolean>(() => {
        return !allVisibleSelected.value && eligibleKeys.value.some(k => selectedKeys.value.includes(k));
    });

    function toggleSelectAll(): void {
        if (allVisibleSelected.value) {
            const eligibleSet = new Set(eligibleKeys.value);
            selectedKeys.value = selectedKeys.value.filter(k => !eligibleSet.has(k));
        } else {
            const existing = new Set(selectedKeys.value);
            for (const k of eligibleKeys.value) existing.add(k);
            selectedKeys.value = Array.from(existing);
        }
    }

    function toggleRowSelection(key: string | number): void {
        if (selectedKeys.value.includes(key)) {
            selectedKeys.value = selectedKeys.value.filter(k => k !== key);
        } else {
            selectedKeys.value = [...selectedKeys.value, key];
        }
    }

    // ── Expansion ──────────────────────────────────────────────────────────

    function toggleExpansion(key: string | number): void {
        if (expandedKeys.value.includes(key)) {
            expandedKeys.value = expandedKeys.value.filter(k => k !== key);
        } else {
            expandedKeys.value = [...expandedKeys.value, key];
        }
    }

    // ── Sort ───────────────────────────────────────────────────────────────

    function handleSort(key: string): unknown {
        if (sort.value && sort.value.key === key) {
            return onSort(key, sort.value.dir === 'asc' ? 'desc' : 'asc');
        }

        return onSort(key, 'asc');
    }

    function isSortedAsc(colKey: string): boolean {
        return sort.value?.key === colKey && sort.value.dir === 'asc';
    }

    function isSortedDesc(colKey: string): boolean {
        return sort.value?.key === colKey && sort.value.dir === 'desc';
    }

    function isActiveSortCol(colKey: string): boolean {
        return sort.value?.key === colKey;
    }

    return {
        allVisibleSelected,
        someVisibleSelected,
        toggleSelectAll,
        toggleRowSelection,
        toggleExpansion,
        handleSort,
        isSortedAsc,
        isSortedDesc,
        isActiveSortCol,
    };
}
