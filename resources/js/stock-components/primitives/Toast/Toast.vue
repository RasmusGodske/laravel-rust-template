<script setup lang="ts">
/**
 * Toast: one short message in the corner that says what became of what a person did, and goes away by itself.
 *
 * It is the answer to the UX decision `action-feedback.worked`: what the person did worked, so they are told in a corner of the screen,
 * never in a banner in the page. A failure is not a toast: it is shown at the field or the button, and stays until it is put right.
 * Several toasts are kept in a `ToastRegion`, which gives them their place and their time.
 *
 * - default slot: the message, one line.
 * - `uxDecision` (required): only the situation this answers (`action-feedback.worked`).
 * - emits `dismiss` when the person closes it.
 */
import type { PropType } from 'vue';
import { X } from 'lucide-vue-next';
import type { SituationsAnsweredBy } from '@/stock-components/ux-decisions';

defineProps({
    /** The UX decision this is the answer to (the list: `ux-decisions/uxDecisions.ts`). */
    uxDecision: {
        type: String as PropType<SituationsAnsweredBy<'toast'>>,
        required: true,
    },
    /** The accessible name of the close button. */
    dismissLabel: { type: String, default: 'Close' },
});

defineEmits<{ dismiss: [] }>();
</script>

<template>
    <div
        role="status"
        :data-ux-decision="uxDecision"
        class="pointer-events-auto flex items-start gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground shadow-lg"
    >
        <span class="min-w-0 flex-1"><slot /></span>
        <button
            type="button"
            class="-me-1 rounded p-0.5 text-muted-foreground hover:text-foreground"
            :aria-label="dismissLabel"
            @click="$emit('dismiss')"
        >
            <X class="size-4" aria-hidden="true" />
        </button>
    </div>
</template>
