<script setup lang="ts">
/**
 * SmallListCard: a list that never grows past a handful of things, as one card with a row for each.
 *
 * It is the answer to the UX decision `collection-display.stays-small`. A list that may one day hold more than about ten is a table
 * in a panel (`TablePanel`) with search and pages, from the first day.
 *
 * - default slot: the rows, each an element such as `<li>` (a `ListRow` is meant for this).
 * - `uxDecision` (required): only the situation this answers.
 */
import type { PropType } from 'vue';
import type { SituationsAnsweredBy } from '@/stock-components/ux-decisions';

defineProps({
    uxDecision: {
        type: String as PropType<SituationsAnsweredBy<'small-list-card'>>,
        required: true,
    },
});
</script>

<template>
    <ul class="divide-y divide-border rounded-lg border border-border bg-card" :data-ux-decision="uxDecision">
        <slot />
    </ul>
</template>
