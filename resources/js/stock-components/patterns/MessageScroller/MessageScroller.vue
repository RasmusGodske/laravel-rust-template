<script lang="ts" setup>
/**
 * Canonical MessageScroller — the relative-positioned container the
 * Viewport and jump Button live inside. Wraps the vendored `ui/message-scroller`
 * base; see `MessageScrollerProvider.vue`'s header for the family's shape.
 */
import type { HTMLAttributes } from 'vue';
import { MessageScroller as UiMessageScroller } from '@/stock-components/ui/message-scroller';
import { cn } from '@/stock-components/lib/cn';
import { messageScrollerBase } from './message-scroller.styles';

interface Props {
    class?: HTMLAttributes['class'];
}

const props = defineProps<Props>();
</script>

<template>
    <UiMessageScroller :class="cn(messageScrollerBase, props.class)">
        <slot />
    </UiMessageScroller>
</template>
