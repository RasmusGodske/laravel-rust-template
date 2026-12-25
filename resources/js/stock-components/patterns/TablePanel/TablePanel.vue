<script setup lang="ts">
import type { PropType } from 'vue';
import type { SituationsAnsweredBy } from '@/stock-components/ux-decisions';

defineProps({
    /** The UX decision this component is the answer to (the list: `ux-decisions/uxDecisions.ts`); it accepts only the situations it answers. */
    uxDecision: {
        type: String as PropType<SituationsAnsweredBy<'table-in-panel'>>,
        required: true,
    },
});
</script>

<template>
    <div class="flex flex-col overflow-hidden rounded-lg border border-border bg-card" :data-ux-decision="uxDecision">
        <!-- Toolbar: search / filters / count summary -->
        <div v-if="$slots.toolbar" class="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <slot name="toolbar" />
        </div>

        <!-- Selection: a subtle active-state row for bulk-selection actions. Only
             rendered when the caller provides the slot (i.e. rows are selected). -->
        <div v-if="$slots.selection" class="border-b border-border bg-muted px-4 py-2.5">
            <slot name="selection" />
        </div>

        <!-- Body: full-bleed. The panel adds NO padding here — this is the point. -->
        <!-- A table wider than the panel (a phone) scrolls inside it, so its columns are never cut off. -->
        <div class="min-w-0 overflow-x-auto" data-testid="table-panel-body">
            <slot />
        </div>

        <!-- Footer: range summary + pagination -->
        <div v-if="$slots.footer" class="border-t border-border px-4 py-2.5">
            <slot name="footer" />
        </div>
    </div>
</template>
