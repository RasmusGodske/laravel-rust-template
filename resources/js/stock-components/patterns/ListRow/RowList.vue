<script setup lang="ts">
import type { SituationsAnsweredBy } from '@/stock-components/ux-decisions';
/**
 * RowList — the bordered list that holds ListRow items: one container, a divider between rows.
 *
 * Closest existing: TablePanel/DataTable, which are for many rows with columns, search and pages; RowList is for the handful of things a person
 * manages on a settings page (a few sessions, tokens, methods), where each row is a title, a line and an action.
 */
defineProps<{
    /** The UX decision this card is the answer to: only the situations whose answer is `small-list-card` (a small list) or `row-list` (a list that can grow, on a phone: rows). */
    uxDecision: SituationsAnsweredBy<'small-list-card' | 'row-list'>;
}>();
</script>

<template>
    <ul class="divide-y divide-border rounded-lg border border-border bg-card">
        <slot />
    </ul>
</template>
