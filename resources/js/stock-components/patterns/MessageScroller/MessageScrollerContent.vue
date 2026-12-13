<script lang="ts" setup>
/**
 * Canonical MessageScrollerContent — the flex column holding `MessageScrollerItem`s
 * plus a hidden tail spacer the engine resizes to hold scroll position steady
 * during turn-anchoring. Wraps the vendored `ui/message-scroller` base; see
 * `MessageScrollerProvider.vue`'s header for the family's shape.
 */
import type { HTMLAttributes } from 'vue';
import { MessageScrollerContent as UiMessageScrollerContent } from '@/stock-components/ui/message-scroller';
import { cn } from '@/stock-components/lib/cn';
import { messageScrollerContentBase } from './message-scroller.styles';

interface Props {
    class?: HTMLAttributes['class'];
    spacerClass?: HTMLAttributes['class'];
}

const props = defineProps<Props>();
</script>

<template>
    <UiMessageScrollerContent :spacerClass="props.spacerClass" :class="cn(messageScrollerContentBase, props.class)">
        <slot />
    </UiMessageScrollerContent>
</template>
