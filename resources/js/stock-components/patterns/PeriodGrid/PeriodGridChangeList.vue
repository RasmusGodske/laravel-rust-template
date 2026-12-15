<script setup lang="ts" generic="V">
/**
 * PeriodGridChangeList — PeriodGrid's companion for a review step: the unsaved
 * changes a grid made, grouped by row.
 *
 * Each row's label heads its changes; each change reads its range at the row's
 * recurrence ("Jul 2026 – Sep 2026", "From Oct 2026, no end date"), what it was
 * and becomes ("6.000 → 9.000", the before struck through), and a remove button.
 * A page puts it in its own review Modal, with the same `rows` and `changes` it
 * gives the grid; removing calls the page's `removeAction` handler with the
 * change's index, and the page drops it from its changes (the grid recomputes
 * the rest). The list reports its own removal first (a `removed` result), then
 * what the page's handler returned.
 *
 * Props: rows, changes, formatValue, problems (per change, shown under it),
 * onRemoveAction (`@remove`).
 */
import type { PropType } from 'vue';
import { computed } from 'vue';
import { X } from 'lucide-vue-next';
import { useDesignSystemLocale } from '@/stock-components/lib/locale';
import { Button } from '@/stock-components/primitives/Button';
import { cn } from '@/stock-components/lib/cn';
import {
    periodGridAfter,
    periodGridArrow,
    periodGridBefore,
    periodGridBeforeAfter,
    periodGridChangeGroup,
    periodGridChangeGroupTitle,
    periodGridChangeItem,
    periodGridChangeItemProblem,
    periodGridChangeItems,
    periodGridChangeList,
    periodGridChangeProblems,
    periodGridChangeRange,
} from './periodGrid.styles';
import { periodGridRangeLabel, periodGridValuesOver, type PeriodGridChange } from './periodGridEditing';
import type { PeriodGridRow } from './periodGridLayout';
import { formatPeriodGridValue, type PeriodGridValueFormatter } from './periodGridText';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

const props = defineProps({
    /** The saved rows — the same rows the grid shows. */
    rows: {
        type: Array as PropType<PeriodGridRow<V>[]>,
        required: true,
    },
    /** The grid's changes (its `v-model:changes`). */
    changes: {
        type: Array as PropType<PeriodGridChange<V>[]>,
        required: true,
    },
    /** Turns a value into text; the grid's default when omitted. */
    formatValue: {
        type: Function as PropType<PeriodGridValueFormatter<V>>,
        default: undefined,
    },
    /** What is wrong with a change (e.g. from the page's save preview); `[]` for nothing. */
    problems: {
        type: Function as PropType<(change: PeriodGridChange<V>, index: number) => string[]>,
        default: undefined,
    },
});
const t = useInjectedTranslate();


const emit = defineEmits<{
    remove: [index: number];
}>();

/** Removes a change: the page's handler does the work. */
function removeChange(index: number): void {
    emit('remove', index);
}

const locale = useDesignSystemLocale();

const format = (value: V) => (props.formatValue ? props.formatValue(value, { compact: false }) : formatPeriodGridValue(value, false, locale));

const groups = computed(() =>
    props.rows.flatMap(row => {
        const items = props.changes.flatMap((change, index) =>
            change.rowKey === row.key
                ? [
                      {
                          index,
                          range: periodGridRangeLabel(row.recurrence, change),
                          before: periodGridValuesOver(row.periods, change, format),
                          after: change.value === null ? 'No value' : format(change.value),
                          problems: props.problems ? props.problems(change, index) : [],
                      },
                  ]
                : [],
        );

        return items.length > 0 ? [{ key: row.key, label: row.label ?? row.key, items }] : [];
    }),
);
</script>

<template>
    <div :class="periodGridChangeList" data-testid="period-grid-change-list">
        <section v-for="group in groups" :key="group.key" :class="periodGridChangeGroup" :aria-label="group.label">
            <h3 :class="periodGridChangeGroupTitle">
                {{ group.label }}
            </h3>
            <ul :class="periodGridChangeItems">
                <li
                    v-for="item in group.items"
                    :key="item.index"
                    :class="cn(periodGridChangeItem, item.problems.length > 0 && periodGridChangeItemProblem)"
                >
                    <span :class="periodGridChangeRange">{{ item.range }}</span>
                    <span :class="periodGridBeforeAfter">
                        <span :class="periodGridBefore">{{ item.before }}</span>
                        <span :class="periodGridArrow" aria-hidden="true">→</span>
                        <span class="sr-only">{{ t('stock-period-grid-change-list-becomes') }}</span>
                        <span :class="periodGridAfter">{{ item.after }}</span>
                    </span>
                    <Button variant="ghost" size="icon-sm" :aria-label="t('stock-period-grid-change-list-remove-this-change')" @click="() => removeChange(item.index)">
                        <X aria-hidden="true" />
                    </Button>
                    <span v-if="item.problems.length > 0" :class="periodGridChangeProblems" role="alert">
                        <span v-for="problem in item.problems" :key="problem">{{ problem }}</span>
                    </span>
                </li>
            </ul>
        </section>
    </div>
</template>
