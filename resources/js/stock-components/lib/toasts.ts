import { reactive } from 'vue';

export interface ToastItem {
    id: number;
    message: string;
}

const state = reactive<{ toasts: ToastItem[] }>({ toasts: [] });
let next = 1;

/** How long a toast stays, in milliseconds. */
export const TOAST_MILLISECONDS = 5000;

/**
 * The toasts on the screen: `show` puts one in the corner and takes it away after a few seconds; `dismiss` takes it away at once.
 * One list for the whole app, drawn by the one `ToastRegion` in the layout.
 */
export function useToasts() {
    function dismiss(id: number) {
        const index = state.toasts.findIndex((toast) => toast.id === id);
        if (index >= 0) state.toasts.splice(index, 1);
    }

    function show(message: string, milliseconds: number = TOAST_MILLISECONDS): number {
        const id = next++;
        state.toasts.push({ id, message });
        if (milliseconds > 0) setTimeout(() => dismiss(id), milliseconds);
        return id;
    }

    return { toasts: state.toasts, show, dismiss };
}
