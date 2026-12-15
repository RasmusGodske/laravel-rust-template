import { onBeforeUnmount, onMounted, ref } from 'vue';
import type { Ref } from 'vue';

/**
 * Whether the phone has a connection, as the browser says. The app keeps no copy of the server's pages and sends nothing later: while
 * this is false, an action that needs the server is disabled with a reason, and a banner says why.
 */
export function useOnline(): { online: Ref<boolean>; offlineReason: string } {
    const online = ref(typeof navigator === 'undefined' ? true : navigator.onLine);
    const update = () => {
        online.value = navigator.onLine;
    };
    onMounted(() => {
        update();
        window.addEventListener('online', update);
        window.addEventListener('offline', update);
    });
    onBeforeUnmount(() => {
        window.removeEventListener('online', update);
        window.removeEventListener('offline', update);
    });
    return { online, offlineReason: 'This needs a connection.' };
}
