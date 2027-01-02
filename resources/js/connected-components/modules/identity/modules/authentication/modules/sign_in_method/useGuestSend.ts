import { router } from '@inertiajs/vue3';
import { ref } from 'vue';
import { useRequestInFlight } from '@/connected-components/modules/identity/modules/authentication/useRequestInFlight';

/**
 * Sends a guest form (sign in, sign up, a new password) and keeps what was typed: the page is not rebuilt when the server sends the person back with an
 * answer, so the fields hold what they held (mistakes are hard to make: a failed send keeps everything typed). `answerCount` counts the answers, so the
 * page can empty only the password when one comes.
 */
export function useGuestSend() {
    const answerCount = ref(0);
    /** A send is on its way: the button shows it, so a slow one is not pressed twice (the one rule for that is `useRequestInFlight`). */
    const { processing, visitOptions } = useRequestInFlight();
    const send = (route: Parameters<typeof router.visit>[0], data: Record<string, string | undefined>): void => {
        router.visit(route, {
            data,
            preserveState: true,
            ...visitOptions,
            onFinish: () => {
                visitOptions.onFinish();
                answerCount.value += 1;
            },
        });
    };
    return { send, answerCount, processing };
}
