<script setup lang="ts">
/**
 * ToastRegion: where the toasts of the app are drawn, fixed to the lower corner (the end side) of the window, one over the other. One per layout.
 * It is a stock overlay: it renders into `componentEnvironment.viewport`, like a dialog, so it stays in the window's corner whatever the page
 * holds. It keeps no message of its own: the messages come from `useToasts().show(...)`. Answers `action-feedback.worked`.
 */
import type { PropType } from 'vue';
import { Toast } from '@/stock-components/primitives/Toast';
import { useToasts } from '@/stock-components/lib/toasts';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';

defineProps({
    componentEnvironment: { type: Object as PropType<ComponentEnvironment>, required: true },
    /** The accessible name of each toast's close button. */
    dismissLabel: { type: String, default: 'Close' },
});

const { toasts, dismiss } = useToasts();
</script>

<template>
    <Teleport v-if="componentEnvironment.viewport !== null" :to="componentEnvironment.viewport">
        <div
            class="pointer-events-none fixed bottom-4 end-4 z-popover flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
            aria-live="polite"
            data-testid="toast-region"
        >
            <Toast
                v-for="toast in toasts"
                :key="toast.id"
                ux-decision="action-feedback.worked"
                :dismiss-label="dismissLabel"
                @dismiss="dismiss(toast.id)"
            >
                {{ toast.message }}
            </Toast>
        </div>
    </Teleport>
</template>
