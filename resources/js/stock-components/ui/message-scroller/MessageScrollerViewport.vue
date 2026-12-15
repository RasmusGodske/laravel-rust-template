<script setup lang="ts">
import type { HTMLAttributes } from 'vue';
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import { SCROLL_KEYS, useMessageScrollerContext } from './useMessageScroller';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

const props = withDefaults(
    defineProps<{
        class?: HTMLAttributes['class'];
        preserveScrollOnPrepend?: boolean;
    }>(),
    {
        preserveScrollOnPrepend: true,
    },
);

const { autoscrolling, handleResize, scrollableAttr, setPreserveScrollOnPrepend, setViewportElement, syncAfterScroll, userScrollIntent } =
    useMessageScrollerContext();

const viewportEl = useTemplateRef<HTMLElement>('viewport');

watch(() => props.preserveScrollOnPrepend, setPreserveScrollOnPrepend, { immediate: true });

function onKeyDown(event: KeyboardEvent) {
    if (SCROLL_KEYS.has(event.key)) userScrollIntent();
}

let resizeObserver: ResizeObserver | null = null;
let resizeFrame = 0;
let removeListeners: (() => void) | null = null;

onMounted(() => {
    const viewport = viewportEl.value;
    setViewportElement(viewport ?? null);
    if (!viewport) return;
    // The region follows a person scrolling it; the listeners are attached here because they do not make it a control.
    viewport.addEventListener('scroll', syncAfterScroll);
    viewport.addEventListener('wheel', userScrollIntent, { passive: true });
    viewport.addEventListener('touchmove', userScrollIntent, { passive: true });
    viewport.addEventListener('keydown', onKeyDown);
    removeListeners = () => {
        viewport.removeEventListener('scroll', syncAfterScroll);
        viewport.removeEventListener('wheel', userScrollIntent);
        viewport.removeEventListener('touchmove', userScrollIntent);
        viewport.removeEventListener('keydown', onKeyDown);
    };
    if (typeof ResizeObserver === 'undefined') return;
    resizeObserver = new ResizeObserver(() => {
        cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(handleResize);
    });
    resizeObserver.observe(viewport);
});

onBeforeUnmount(() => {
    removeListeners?.();
    cancelAnimationFrame(resizeFrame);
    resizeObserver?.disconnect();
    resizeObserver = null;
    setViewportElement(null);
});

const t = useInjectedTranslate();
</script>

<template>
    <div
        ref="viewport"
        data-slot="message-scroller-viewport"
        role="region"
        :aria-label="t('stock-message-scroller-viewport-messages')"
        :tabindex="0"
        :data-scrollable="scrollableAttr"
        :data-autoscrolling="autoscrolling ? '' : undefined"
        :class="
            cn(
                'size-full min-h-0 min-w-0 scroll-fade-b scrollbar-thin scrollbar-gutter-stable overflow-y-auto overscroll-contain contain-content data-autoscrolling:scrollbar-none',
                props.class,
            )
        "
    >
        <slot />
    </div>
</template>
