<script lang="ts" setup>
/**
 * Canonical MessageScrollerItem — one row. `messageId` is the stable id used
 * for `scrollToMessage`/visibility tracking; `scrollAnchor` marks a turn
 * start the engine re-anchors to while a reply streams below it. Wraps the
 * vendored `ui/message-scroller` base; see `MessageScrollerProvider.vue`'s
 * header for the family's shape.
 */
import type { HTMLAttributes } from 'vue';
import { MessageScrollerItem as UiMessageScrollerItem } from '@/stock-components/ui/message-scroller';
import { cn } from '@/stock-components/lib/cn';
import { messageScrollerItemBase } from './message-scroller.styles';

interface Props {
    messageId?: string;
    scrollAnchor?: boolean;
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    scrollAnchor: false,
});
</script>

<template>
    <UiMessageScrollerItem :messageId="messageId" :scrollAnchor="scrollAnchor" :class="cn(messageScrollerItemBase, props.class)">
        <slot />
    </UiMessageScrollerItem>
</template>
