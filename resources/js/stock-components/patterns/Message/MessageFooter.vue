<script lang="ts" setup>
/**
 * Canonical MessageFooter — status / actions, rendered below the bubble
 * (e.g. "Delivered", a failed-send retry `Button`). A slot: omit
 * `MessageFooter` entirely from a `Message` composition for "no footer" (no
 * reserved space) — this component never self-hides, it's the caller's
 * composition that decides presence.
 *
 * Same scale/padding/ghost rule as `MessageHeader` (see `message.styles.ts`);
 * additionally right-aligns its own row content when the message is
 * `align="end"`.
 *
 * Wraps the vendored `ui/message` base. No semantic-token reskin needed.
 */
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import { MessageFooter as UiMessageFooter } from '@/stock-components/ui/message';
import { cn } from '@/stock-components/lib/cn';
import { messageFooterBase } from './message.styles';

interface Props extends PrimitiveProps {
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    as: 'div',
});
</script>

<template>
    <UiMessageFooter :as="as" :asChild="asChild" :class="cn(messageFooterBase, props.class)">
        <slot />
    </UiMessageFooter>
</template>
