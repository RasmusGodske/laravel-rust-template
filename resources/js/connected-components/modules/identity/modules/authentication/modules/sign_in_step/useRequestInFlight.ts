import { ref } from 'vue';

/**
 * Says that a request is on its way, so the buttons show it and a slow one is not pressed twice. `visitOptions` is spread into a `router.visit`;
 * `whileRunning` wraps a request of our own, and lets go again when it ends, also when it fails.
 */
export function useRequestInFlight() {
    const requestInFlight = ref(false);
    const visitOptions = {
        onStart: () => (requestInFlight.value = true),
        onFinish: () => (requestInFlight.value = false),
    };
    async function whileRunning(request: () => Promise<void>): Promise<void> {
        requestInFlight.value = true;
        try {
            await request();
        } finally {
            requestInFlight.value = false;
        }
    }
    return { requestInFlight, visitOptions, whileRunning };
}
