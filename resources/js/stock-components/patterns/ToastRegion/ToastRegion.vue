<script setup lang="ts">
/**
 * ToastRegion: where the toasts of the app are drawn, in the lower corner (the end side), one over the other. One per layout.
 * It holds no message of its own: the messages come from `useToasts().show(...)`. Answers `action-feedback.worked`.
 */
import { Toast } from '@/stock-components/primitives/Toast';
import { useToasts } from '@/stock-components/lib/toasts';

defineProps({
    /** The accessible name of each toast's close button. */
    dismissLabel: { type: String, default: 'Close' },
});

const { toasts, dismiss } = useToasts();
</script>

<template>
    <!-- Zero height and stuck to the foot of the scrolling area: the toasts rise from the corner and stay while the page scrolls. -->
    <div class="pointer-events-none sticky bottom-4 z-50 h-0" aria-live="polite" data-testid="toast-region">
        <div class="absolute bottom-0 end-4 flex w-full max-w-sm flex-col gap-2">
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
    </div>
</template>
