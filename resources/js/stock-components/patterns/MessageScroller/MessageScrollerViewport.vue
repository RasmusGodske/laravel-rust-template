<script lang="ts" setup>
/**
 * Canonical MessageScrollerViewport — the native scroll region (`role="region"`).
 * `preserveScrollOnPrepend` (default `true`) keeps the reader's view stable
 * when history is prepended above. Wraps the vendored `ui/message-scroller`
 * base; see `MessageScrollerProvider.vue`'s header for the family's shape.
 */
import type { HTMLAttributes } from 'vue';
import { MessageScrollerViewport as UiMessageScrollerViewport } from '@/stock-components/ui/message-scroller';
import { cn } from '@/stock-components/lib/cn';
import { messageScrollerViewportBase } from './message-scroller.styles';

interface Props {
    class?: HTMLAttributes['class'];
    preserveScrollOnPrepend?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    preserveScrollOnPrepend: true,
});
</script>

<template>
    <UiMessageScrollerViewport :preserveScrollOnPrepend="preserveScrollOnPrepend" :class="cn(messageScrollerViewportBase, props.class)">
        <slot />
    </UiMessageScrollerViewport>
</template>
