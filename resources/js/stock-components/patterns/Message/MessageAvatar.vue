<script lang="ts" setup>
/**
 * Canonical MessageAvatar — a pure positioning container for a `Message`'s
 * avatar. Anchored to the bottom of the message row (`self-end`), with a
 * compensation so it re-aligns with the bubble's bottom (not the footer's)
 * when a `MessageFooter` is present — see `message.styles.ts`'s header
 * comment (mechanism 2) for the full explanation.
 *
 * It does NOT render an avatar itself — it wraps whatever is passed into its
 * default slot, typically the canonical `Avatar` primitive
 * (`design-system/primitives/Avatar/`). Same "presentational container only"
 * shape as `BubbleReactions`.
 *
 * Wraps the vendored `ui/message` base. No semantic-token reskin needed —
 * `bg-muted` is already a semantic token, matching upstream.
 */
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import { MessageAvatar as UiMessageAvatar } from '@/stock-components/ui/message';
import { cn } from '@/stock-components/lib/cn';
import { messageAvatarBase } from './message.styles';

interface Props extends PrimitiveProps {
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    as: 'div',
});
</script>

<template>
    <UiMessageAvatar :as="as" :asChild="asChild" :class="cn(messageAvatarBase, props.class)">
        <slot />
    </UiMessageAvatar>
</template>
