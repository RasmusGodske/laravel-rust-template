import { ref } from 'vue';

/**
 * Says that a request is on its way, so the buttons show it and a slow one is not pressed twice. `visitOptions` is spread into a `router.visit`;
 * `markProcessingWhile` wraps a request of our own, and lets go again when it ends, also when it fails.
 */
export function useRequestInFlight() {
    const processing = ref(false);
    const visitOptions = {
        onStart: () => (processing.value = true),
        onFinish: () => (processing.value = false),
    };
    async function markProcessingWhile(request: () => Promise<void>): Promise<void> {
        processing.value = true;
        try {
            await request();
        } finally {
            processing.value = false;
        }
    }
    return { processing, visitOptions, markProcessingWhile };
}
