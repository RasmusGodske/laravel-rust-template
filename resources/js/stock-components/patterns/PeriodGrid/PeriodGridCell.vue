<script setup lang="ts" generic="V">
import { directionalIcon } from '@/stock-components/lib/directionalIcon';
/**
 * PeriodGridCell — one cell of a PeriodGrid lane, internal to PeriodGrid.
 *
 * Renders a cell from `layoutPeriodGridRow` as a list item at its place in the
 * lane: a value bar (PeriodValue, with arrows at open ends), a dashed
 * several-values cell, or a hatched "No value" cell. Each is a button so the
 * keyboard reaches it. The label and its position come from
 * `labelPeriodGridCell` for the part of the lanes in view, which the cell reads
 * from PeriodGrid (`periodGridViewKey`), so a bar's label follows the visible
 * part of the bar as the grid scrolls. A cell outside the view gets one constant
 * view (`periodGridCellView`), so scrolling doesn't update it at all.
 *
 * The cell doesn't draw its own hover card: it reports pointer and focus, with
 * its card and itself, and PeriodGrid shows the grid's one card next to it (a tooltip per
 * cell made long histories slow to open). The card (and the accessible name
 * made from it) doesn't depend on the view, so it is not recomputed on scroll.
 */
import type { PropType } from 'vue';
import { computed, inject } from 'vue';
import { ArrowLeft, ArrowRight } from 'lucide-vue-next';
import type { TimelinePeriod } from '@/stock-components/lib/timeline';
import { PeriodValue } from '@/stock-components/primitives/PeriodValue';
import {
    periodGridArrowEnd,
    periodGridArrowStart,
    periodGridCellSlot,
    periodGridEmptyCell,
    periodGridEmptyText,
    periodGridSeveralCell,
    periodGridSeveralText,
    periodGridValueLabel,
} from './periodGrid.styles';
import { periodGridCellView, type PeriodGridCellLayout } from './periodGridLayout';
import { describePeriodGridCell, labelPeriodGridCell, type PeriodGridHoverCard, type PeriodGridValueFormatter } from './periodGridText';
import { periodGridViewKey } from './usePeriodGridScroll';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

const props = defineProps({
    /** The environment this component is shown in (viewport, input, clock, locale): everything it would otherwise ask the browser. */
    componentEnvironment: {
        type: Object as PropType<ComponentEnvironment>,
        required: true,
    },
    cell: {
        type: Object as PropType<PeriodGridCellLayout<V>>,
        required: true,
    },
    formatValue: {
        type: Function as PropType<PeriodGridValueFormatter<V>>,
        required: true,
    },
});

const emit = defineEmits<{
    /** The pointer rests on the cell. */
    point: [target: HTMLElement, card: PeriodGridHoverCard, cell: PeriodGridCellLayout<V>];
    /** The cell takes focus. */
    focus: [target: HTMLElement, card: PeriodGridHoverCard, cell: PeriodGridCellLayout<V>];
    /** The pointer or focus leaves the cell. */
    leave: [target: HTMLElement];
    /** The cell is pressed. */
    press: [event: PointerEvent];
    open: [];
}>();

defineSlots<{
    /** Replaces a value bar's label; `text` is what fits the bar ('' when nothing does). */
    value?(props: { value: V; period: TimelinePeriod<V>; text: string }): unknown;
}>();

const lanesInView = inject(periodGridViewKey);

if (!lanesInView) {
    throw new Error('PeriodGridCell renders only inside a PeriodGrid');
}

/** The part of the lane the label is laid out against: the live view, or one constant view when out of it. */
const view = computed(() => periodGridCellView(props.cell, lanesInView.value.start, lanesInView.value.end));

const label = computed(() => labelPeriodGridCell(props.cell, view.value.start, view.value.end, props.formatValue));

const card = computed(() => describePeriodGridCell(props.cell, value => props.formatValue(value, { compact: false })));

/** The cell's accessible name: its hover card on one line. */
const accessibleName = computed(() => [card.value.title, ...card.value.lines].join(', '));

/** What the cell reports to PeriodGrid, which shows the hover card. */
const hoverListeners = {
    pointerenter: (event: PointerEvent) => {
        if (event.pointerType !== 'touch') {
            emit('point', event.currentTarget as HTMLElement, card.value, props.cell);
        }
    },
    pointerleave: (event: PointerEvent) => emit('leave', event.currentTarget as HTMLElement),
    pointerdown: (event: PointerEvent) => emit('press', event),
    focus: (event: FocusEvent) => emit('focus', event.currentTarget as HTMLElement, card.value, props.cell),
    blur: (event: FocusEvent) => emit('leave', event.currentTarget as HTMLElement),
};

function pressed(event: MouseEvent): void {
    if (event.detail === 0) {
        event.stopPropagation();
        emit('open');
    }
}
</script>

<template>
    <li
        :class="periodGridCellSlot"
        :style="{ left: `${cell.left}px`, width: `${cell.width}px` }"
        :data-cell-kind="cell.kind"
        :data-cell-key="cell.key"
    >
        <PeriodValue
            :componentEnvironment="componentEnvironment"
            v-if="cell.kind === 'value'"
            :tone="cell.period.tone"
            :joinStart="cell.openStart"
            :joinEnd="cell.openEnd"
            :aria-label="accessibleName"
            v-on="hoverListeners"
            @click="pressed"
        >
            <span :class="periodGridValueLabel" :style="{ left: `${label.labelX}px` }">
                <slot name="value" :value="cell.period.value" :period="cell.period" :text="label.text">
                    {{ label.text }}
                </slot>
            </span>
            <ArrowLeft v-if="cell.openStart" :class="[directionalIcon, periodGridArrowStart]" :size="14" aria-hidden="true" />
            <ArrowRight v-if="cell.openEnd" :class="[directionalIcon, periodGridArrowEnd]" :size="14" aria-hidden="true" />
        </PeriodValue>
        <PeriodValue
            :componentEnvironment="componentEnvironment"
            v-else-if="cell.kind === 'several'"
            bare
            :class="periodGridSeveralCell"
            :aria-label="accessibleName"
            v-on="hoverListeners"
            @click="pressed"
        >
            <span :class="periodGridSeveralText">{{ label.text }}</span>
        </PeriodValue>
        <PeriodValue
            :componentEnvironment="componentEnvironment"
            v-else
            bare
            :class="periodGridEmptyCell"
            :aria-label="accessibleName"
            v-on="hoverListeners"
            @click="pressed"
        >
            <span :class="periodGridEmptyText" :style="{ left: `${label.labelX}px` }">{{ label.text }}</span>
        </PeriodValue>
    </li>
</template>
