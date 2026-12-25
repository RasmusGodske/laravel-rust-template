<script setup lang="ts">
/**
 * Canonical EmptyState pattern — a centered empty-list / zero-data state.
 *
 * Props-in / slot-out; zero business knowledge.
 *
 * The caller supplies a Lucide icon component via the `icon` prop. The
 * component renders it at `size-16 opacity-70` in the design-system-canonical
 * size for empty-state hero icons. Title is required (font-medium text-body).
 * Description is optional (text-muted-foreground text-sm). An optional default
 * slot provides action buttons below the description.
 */
import type { Component, PropType } from 'vue';
import type { SituationsAnsweredBy } from '@/stock-components/ux-decisions';


defineProps({
    /** The UX decision this component is the answer to (the list: `ux-decisions/uxDecisions.ts`); it accepts only the situations it answers. */
    uxDecision: {
        type: String as PropType<SituationsAnsweredBy<'reason-and-same-button' | 'reason-and-link-button' | 'reason-only' | 'says-so-and-clear-button'>>,
        required: true,
    },
    /** Lucide icon component, e.g. `import { Inbox } from 'lucide-vue-next'` */
    icon: {
        // A Lucide icon is a function component, other components are objects.
        type: [Object, Function] as PropType<Component>,
        required: true,
    },
    /** Required headline text — font-medium text-body. */
    title: {
        type: String,
        required: true,
    },
    /** Optional supporting text beneath the title. */
    description: {
        type: String,
        default: undefined,
    },
});
</script>

<template>
    <div class="flex flex-col items-center justify-center gap-4 py-12 text-center" :data-ux-decision="uxDecision">
        <component :is="icon" class="size-16 opacity-70 text-body" aria-hidden="true" />
        <div class="space-y-1">
            <p class="font-medium text-body">{{ title }}</p>
            <p v-if="description" class="text-sm text-muted-foreground">
                {{ description }}
            </p>
        </div>
        <div v-if="$slots.default" class="mt-2">
            <slot />
        </div>
    </div>
</template>
