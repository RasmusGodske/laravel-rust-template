<script lang="ts" setup>
/**
 * Canonical MessageContent — the column holding a message's `MessageHeader`,
 * `Bubble`, and `MessageFooter`. Propagates end-alignment to any direct
 * child carrying a `data-slot` attribute (header/bubble/footer alike) when
 * the parent `Message` is `align="end"` — see `message.styles.ts`'s header
 * comment (mechanism 1).
 *
 * Wraps the vendored `ui/message` base. No semantic-token reskin needed —
 * purely structural.
 */
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import { MessageContent as UiMessageContent } from '@/stock-components/ui/message';
import { cn } from '@/stock-components/lib/cn';
import { messageContentBase } from './message.styles';

interface Props extends PrimitiveProps {
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    as: 'div',
});
</script>

<template>
    <UiMessageContent :as="as" :asChild="asChild" :class="cn(messageContentBase, props.class)">
        <slot />
    </UiMessageContent>
</template>
