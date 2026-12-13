<script setup lang="ts">
/**
 * PeriodGridHoverCard — the one hover card of a PeriodGrid, internal to it.
 *
 * Shows the card of the cell pointed at or focused, next to that cell, with
 * the lines editing adds (what a changed span was, a gesture hint). The
 * trigger is a hidden stand-in that only anchors the card to the cell; the
 * cells report pointer and focus to `state` (`usePeriodGridHoverCard`). It is a
 * component of its own so that opening a card re-renders only the card.
 */
import type { PropType } from 'vue';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/stock-components/ui/tooltip';
import { periodGridHoverCard, periodGridHoverChange, periodGridHoverHint, periodGridHoverLine, periodGridHoverTitle } from './periodGrid.styles';
import type { PeriodGridHoverCardState } from './usePeriodGridHoverCard';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

const props = defineProps({
    /** The environment this component is shown in (viewport, input, clock, locale): everything it would otherwise ask the browser. */
    componentEnvironment: {
        type: Object as PropType<ComponentEnvironment>,
        required: true,
    },
    state: {
        type: Object as PropType<PeriodGridHoverCardState>,
        required: true,
    },
});

function handleOpenChange(open: boolean): void {
    if (!open) {
        props.state.close();
    }
}
</script>

<template>
    <Tooltip :open="state.open.value" disableHoverableContent @update:open="handleOpenChange">
        <TooltipTrigger :reference="state.shown.value?.target" asChild>
            <span hidden />
        </TooltipTrigger>
        <TooltipContent :componentEnvironment="componentEnvironment" v-if="state.shown.value" :class="periodGridHoverCard">
            <p :class="periodGridHoverTitle">
                {{ state.shown.value.card.title }}
            </p>
            <p v-for="line in state.shown.value.card.lines" :key="line" :class="periodGridHoverLine">
                {{ line }}
            </p>
            <p v-if="state.shown.value.extras?.change" :class="periodGridHoverChange">
                {{ state.shown.value.extras.change }}
            </p>
            <p v-if="state.shown.value.extras?.hint" :class="periodGridHoverHint">
                {{ state.shown.value.extras.hint }}
            </p>
        </TooltipContent>
    </Tooltip>
</template>
