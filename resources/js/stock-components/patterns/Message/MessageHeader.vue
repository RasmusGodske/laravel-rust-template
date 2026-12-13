<script lang="ts" setup>
/**
 * Canonical MessageHeader — sender name / timestamp, rendered above the
 * bubble. A slot: omit `MessageHeader` entirely from a `Message` composition
 * for "no header" (no reserved space) — this component never self-hides,
 * it's the caller's composition that decides presence.
 *
 * `text-xs text-muted-foreground` per the design doc's accessibility note
 * (timestamps use this scale/token). Padding matches `BubbleContent`'s own
 * horizontal padding and zeroes out when the composed `Bubble` is
 * `variant="ghost"` — see `message.styles.ts`.
 *
 * Wraps the vendored `ui/message` base. No semantic-token reskin needed — the
 * resolved classes already match our type scale and semantic tokens.
 */
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import { MessageHeader as UiMessageHeader } from '@/stock-components/ui/message';
import { cn } from '@/stock-components/lib/cn';
import { messageHeaderBase } from './message.styles';

interface Props extends PrimitiveProps {
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    as: 'div',
});
</script>

<template>
    <UiMessageHeader :as="as" :asChild="asChild" :class="cn(messageHeaderBase, props.class)">
        <slot />
    </UiMessageHeader>
</template>
