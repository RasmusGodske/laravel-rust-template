<script setup lang="ts">
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { PropType } from 'vue';
/**
 * PeriodGridStepCard — the card next to the change the changes bar stepped to,
 * internal to PeriodGrid: the row, the change's range ("Jul 2026 – Sep 2026"),
 * and what it was and becomes ("6.000 → 9.000"). It sits on the ring the lane
 * draws around the change and shows only while stepping — below it, so it
 * never covers the changes bar's own Previous / Next.
 */
import { computed, inject } from 'vue';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/stock-components/ui/tooltip';
import {
    periodGridAfter,
    periodGridArrow,
    periodGridBefore,
    periodGridBeforeAfter,
    periodGridHoverLine,
    periodGridHoverTitle,
    periodGridStepCard,
} from './periodGrid.styles';
import { periodGridRangeLabel, periodGridValuesOver } from './periodGridEditing';
import { periodGridEditingKey } from './usePeriodGridEditing';

import { useTranslate } from '@/stock-components/lib/translations.generated';

const props = defineProps({
    /** The environment this component is shown in (viewport, input, clock, locale): everything it would otherwise ask the browser. */
    componentEnvironment: {
        type: Object as PropType<ComponentEnvironment>,
        required: true,
    },
});
const t = useTranslate(() => props.componentEnvironment);


const editing = inject(periodGridEditingKey);

if (!editing) {
    throw new Error('PeriodGridStepCard renders only inside a PeriodGrid');
}

const card = computed(() => {
    const change = editing.step.value?.change;
    const saved = change ? editing.savedRow(change.rowKey) : undefined;

    if (!change || !saved) {
        return null;
    }

    return {
        title: saved.label ?? saved.key,
        range: periodGridRangeLabel(saved.recurrence, change),
        before: periodGridValuesOver(saved.periods, change, editing.format),
        after: change.value === null ? 'No value' : editing.format(change.value),
    };
});
</script>

<template>
    <Tooltip :open="card !== null && editing.stepAnchor.value !== null" disableHoverableContent>
        <TooltipTrigger :reference="editing.stepAnchor.value ?? undefined" asChild>
            <span hidden />
        </TooltipTrigger>
        <TooltipContent :componentEnvironment="componentEnvironment" v-if="card" side="bottom" :class="periodGridStepCard">
            <p :class="periodGridHoverTitle">
                {{ card.title }}
            </p>
            <p :class="periodGridHoverLine">
                {{ card.range }}
            </p>
            <p :class="[periodGridHoverLine, periodGridBeforeAfter]">
                <span :class="periodGridBefore">{{ card.before }}</span>
                <span :class="periodGridArrow" aria-hidden="true">→</span>
                <span class="sr-only">{{ t('stock-period-grid-step-card-becomes') }}</span>
                <span :class="periodGridAfter">{{ card.after }}</span>
            </p>
        </TooltipContent>
    </Tooltip>
</template>
