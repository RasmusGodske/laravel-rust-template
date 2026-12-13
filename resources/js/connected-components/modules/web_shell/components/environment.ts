import { onBeforeUnmount, onMounted, ref } from 'vue';
import type { Ref } from 'vue';

/** A clock that ticks once a minute, so pages that show "now" stay current without each one running a timer. */
export function useClock(): Ref<Date> {
    const now = ref(new Date());
    let timer: ReturnType<typeof setInterval> | undefined;
    onMounted(() => {
        timer = setInterval(() => {
            now.value = new Date();
        }, 60_000);
    });
    onBeforeUnmount(() => clearInterval(timer));
    return now;
}

export function browserLocale(): string {
    return navigator.language || 'en-GB';
}

export function browserTimeZone(): string {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export function pointerKind(): 'touch' | 'pointer' {
    return window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'pointer';
}
