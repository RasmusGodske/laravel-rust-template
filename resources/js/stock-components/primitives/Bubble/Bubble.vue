<script lang="ts" setup>
/**
 * Canonical Bubble primitive — the framed message surface for a single chat
 * message. Owns `variant` (look) and `align` (left/right). Knows nothing
 * about avatars, senders (`Message`) or semantic roles like "me"/"AI"
 * (`ChatMessage` maps a sender to a variant + align pair on top of this).
 *
 * Wraps the vendored `ui/bubble` base (reka-ui `Primitive`, `as`/`as-child`
 * polymorphism, `data-slot`/`data-variant`/`data-align` attributes) and
 * reskins its class output onto the semantic tokens — see `bubble.styles.ts`
 * for the full variant → token mapping and why the override lands cleanly
 * without touching the pristine vendor files.
 */
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import { Bubble as UiBubble } from '@/stock-components/ui/bubble';
import { cn } from '@/stock-components/lib/cn';
import { bubbleVariants, type BubbleAlign, type BubbleVariant } from './bubble.styles';

/** @public — consumed by downstream sprint tasks (Message, ChatMessage) once built */
export type { BubbleAlign, BubbleVariant } from './bubble.styles';

interface Props extends PrimitiveProps {
    variant?: BubbleVariant;
    align?: BubbleAlign;
    class?: HTMLAttributes['class'];
}

const props = withDefaults(defineProps<Props>(), {
    variant: 'secondary',
    align: 'start',
    as: 'div',
});
</script>

<template>
    <UiBubble :as="as" :asChild="asChild" :variant="variant" :align="align" :class="cn(bubbleVariants({ variant }), props.class)">
        <slot />
    </UiBubble>
</template>
